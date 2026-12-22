package org.soundtof.app

import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.util.Base64
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.result.contract.ActivityResultContracts
import androidx.webkit.WebViewAssetLoader
import java.io.ByteArrayOutputStream
import java.util.concurrent.Executors

class MainActivity : ComponentActivity() {
    private lateinit var webView: WebView
    private lateinit var assetLoader: WebViewAssetLoader
    private val io = Executors.newSingleThreadExecutor()

    @Volatile private var pendingSaveName = "soundtof-export.bin"
    @Volatile private var pendingSaveMime = "application/octet-stream"
    @Volatile private var pendingSaveBytes: ByteArray? = null
    @Volatile private var exportPickerOpen = false

    private val openImage = registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri: Uri? ->
        if (uri == null) return@registerForActivityResult
        io.execute {
            try {
                try {
                    contentResolver.takePersistableUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION)
                } catch (_: SecurityException) {
                    // Some document providers grant a temporary read permission only.
                }
                val mime = contentResolver.getType(uri) ?: "image/jpeg"
                val imageBytes = contentResolver.openInputStream(uri)?.use { input ->
                    val output = ByteArrayOutputStream()
                    val buffer = ByteArray(48 * 1024)
                    var total = 0
                    while (true) {
                        val count = input.read(buffer)
                        if (count < 0) break
                        total += count
                        require(total <= 32 * 1024 * 1024) { "Image exceeds the 32 MiB import limit" }
                        output.write(buffer, 0, count)
                    }
                    output.toByteArray()
                } ?: error("Unable to read selected image")
                val encoded = Base64.encodeToString(imageBytes, Base64.NO_WRAP)
                val chunks = encoded.chunked(64 * 1024) // split only after encoding; all chunks remain valid Base64 text
                webView.post {
                    webView.evaluateJavascript(
                        "window.SoundTofAndroid?.beginImageTransfer(" + org.json.JSONObject.quote(mime) + ")",
                        null
                    )
                    chunks.forEach { chunk ->
                        webView.evaluateJavascript(
                            "window.SoundTofAndroid?.appendImageChunk(" + org.json.JSONObject.quote(chunk) + ")",
                            null
                        )
                    }
                    webView.evaluateJavascript("window.SoundTofAndroid?.finishImageTransfer()", null)
                }
            } catch (error: Exception) {
                val message = org.json.JSONObject.quote(error.message ?: "Image import failed")
                webView.post { webView.evaluateJavascript("window.SoundTofAndroid?.receiveError($message)", null) }
            }
        }
    }

    private val createDocument = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
        val uri = result.data?.data
        val bytes = pendingSaveBytes
        pendingSaveBytes = null
        exportPickerOpen = false
        if (result.resultCode == RESULT_OK && uri != null && bytes != null) {
            io.execute {
                try {
                    contentResolver.openOutputStream(uri, "wt")?.use { it.write(bytes) }
                        ?: error("Unable to open destination document")
                    webView.post {
                        webView.evaluateJavascript(
                            "window.SoundTofAndroid?.saveCompleted(true," +
                                org.json.JSONObject.quote(pendingSaveName) + ")",
                            null
                        )
                    }
                } catch (error: Exception) {
                    val message = org.json.JSONObject.quote(error.message ?: "Export failed")
                    webView.post { webView.evaluateJavascript("window.SoundTofAndroid?.receiveError($message)", null) }
                }
            }
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        webView = WebView(this).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = false
            settings.allowFileAccess = false
            settings.allowContentAccess = false
            settings.setSupportMultipleWindows(false)
            webViewClient = object : WebViewClient() {
                override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? {
                    return assetLoader.shouldInterceptRequest(request.url)
                }

                override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                    return request.url.host != "appassets.androidplatform.net"
                }
            }
            webChromeClient = WebChromeClient()
            addJavascriptInterface(Bridge(), "SoundTofNative")
        }
        setContentView(webView)
        if (savedInstanceState != null && webView.restoreState(savedInstanceState) != null) {
            // WebView state restored; the document remains same-origin and local-only.
        } else {
            webView.loadUrl("https://appassets.androidplatform.net/assets/SoundTof-Standalone.html")
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        webView.saveState(outState)
        super.onSaveInstanceState(outState)
    }

    override fun onPause() {
        webView.onPause()
        super.onPause()
    }

    override fun onResume() {
        super.onResume()
        if (::webView.isInitialized) webView.onResume()
    }

    inner class Bridge {
        @JavascriptInterface
        fun openImagePicker() {
            runOnUiThread {
                if (!isFinishing && !isDestroyed) openImage.launch(arrayOf("image/*"))
            }
        }

        @JavascriptInterface
        fun beginSave(name: String, mime: String) {
            require(name.isNotBlank() && name.length <= 180) { "Invalid export filename" }
            require(mime.isNotBlank() && mime.length <= 120 && mime.contains('/')) { "Invalid export MIME type" }
            synchronized(saveLock) {
                check(saveBuffer == null && pendingSaveBytes == null && !exportPickerOpen) {
                    "An export is already in progress"
                }
                pendingSaveName = name.substringAfterLast('/').substringAfterLast('\\').take(180)
                    .ifBlank { "soundtof-export.bin" }
                pendingSaveMime = mime.take(120)
                saveBuffer = ByteArrayOutputStream()
            }
        }

        @JavascriptInterface
        fun appendSaveChunk(base64: String) {
            require(base64.isNotEmpty() && base64.length <= 64 * 1024 * 2) { "Invalid export chunk size" }
            require(base64.length % 4 == 0) { "Base64 chunk must be four-character aligned" }
            val chunk = Base64.decode(base64, Base64.NO_WRAP)
            synchronized(saveLock) {
                val buffer = saveBuffer ?: error("No active export")
                require(buffer.size().toLong() + chunk.size <= MAX_EXPORT_BYTES) {
                    "Export exceeds the 64 MiB limit"
                }
                buffer.write(chunk)
            }
        }

        @JavascriptInterface
        fun finishSave() {
            val bytes = synchronized(saveLock) {
                val value = saveBuffer?.toByteArray() ?: error("No active export")
                saveBuffer = null
                value
            }
            pendingSaveBytes = bytes
            exportPickerOpen = true
            runOnUiThread {
                if (isFinishing || isDestroyed) {
                    pendingSaveBytes = null
                    exportPickerOpen = false
                    return@runOnUiThread
                }
                val intent = Intent(Intent.ACTION_CREATE_DOCUMENT).apply {
                    addCategory(Intent.CATEGORY_OPENABLE)
                    type = pendingSaveMime
                    putExtra(Intent.EXTRA_TITLE, pendingSaveName)
                }
                createDocument.launch(intent)
            }
        }
    }

    private val saveLock = Any()
    @Volatile private var saveBuffer: ByteArrayOutputStream? = null

    override fun onDestroy() {
        synchronized(saveLock) { saveBuffer = null }
        pendingSaveBytes = null
        webView.removeJavascriptInterface("SoundTofNative")
        webView.stopLoading()
        webView.destroy()
        io.shutdownNow()
        super.onDestroy()
    }

    companion object {
        private const val MAX_EXPORT_BYTES = 64L * 1024L * 1024L
    }
}
