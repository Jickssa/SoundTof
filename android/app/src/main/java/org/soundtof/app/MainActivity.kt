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
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.FileOutputStream
import java.io.IOException
import java.util.concurrent.Executors

class MainActivity : ComponentActivity() {
    private lateinit var webView: WebView
    private lateinit var assetLoader: WebViewAssetLoader
    private val io = Executors.newSingleThreadExecutor()

    @Volatile private var pendingSaveName = "soundtof-export.bin"
    @Volatile private var pendingSaveMime = "application/octet-stream"
    private var pendingSaveFile: File? = null
    @Volatile private var exportPickerOpen = false

    private val openImage = registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri: Uri? ->
        if (uri == null) return@registerForActivityResult
        io.execute {
            try {
                var persistedReadPermission = false
                try {
                    contentResolver.takePersistableUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION)
                    persistedReadPermission = true
                } catch (_: SecurityException) {
                    // Some document providers grant a temporary read permission only.
                }
                val imageTransfer = try {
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
                    mime to imageBytes
                } finally {
                    if (persistedReadPermission) {
                        try {
                            contentResolver.releasePersistableUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION)
                        } catch (_: SecurityException) {
                            // Providers may revoke the grant before it is released.
                        }
                    }
                }
                val (mime, imageBytes) = imageTransfer
                webView.post {
                    webView.evaluateJavascript(
                        "window.SoundTofAndroid?.beginImageTransfer(" + org.json.JSONObject.quote(mime) + ")",
                        null
                    )
                    val chunkSize = 48 * 1024
                    var offset = 0
                    while (offset < imageBytes.size) {
                        val length = minOf(chunkSize, imageBytes.size - offset)
                        val chunk = Base64.encodeToString(imageBytes, offset, length, Base64.NO_WRAP)
                        webView.evaluateJavascript(
                            "window.SoundTofAndroid?.appendImageChunk(" + org.json.JSONObject.quote(chunk) + ")",
                            null
                        )
                        offset += length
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
        val (file, name) = synchronized(saveLock) {
            val savedFile = pendingSaveFile
            val savedName = pendingSaveName
            pendingSaveFile = null
            exportPickerOpen = false
            savedFile to savedName
        }
        if (result.resultCode == RESULT_OK && uri != null && file != null) {
            io.execute {
                try {
                    file.inputStream().use { input ->
                        contentResolver.openOutputStream(uri, "wt")?.use { output ->
                            input.copyTo(output, 48 * 1024)
                        }
                    }
                        ?: error("Unable to open destination document")
                    webView.post {
                        webView.evaluateJavascript(
                            "window.SoundTofAndroid?.saveCompleted(true," +
                                org.json.JSONObject.quote(name) + ")",
                            null
                        )
                    }
                } catch (error: Exception) {
                    val message = org.json.JSONObject.quote(error.message ?: "Export failed")
                    webView.post { webView.evaluateJavascript("window.SoundTofAndroid?.receiveError($message)", null) }
                } finally {
                    if (file.exists() && !file.delete()) {
                        android.util.Log.w("SoundTof", "Unable to remove temporary export file")
                    }
                }
            }
        } else {
            file?.delete()
            webView.evaluateJavascript(
                "window.SoundTofAndroid?.saveCompleted(false," + org.json.JSONObject.quote(name) + ")",
                null
            )
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        restorePendingExport(savedInstanceState)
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
                    if (!isTrustedAssetUri(request.url)) {
                        return WebResourceResponse("text/plain", "utf-8", ByteArrayInputStream(byteArrayOf()))
                    }
                    return assetLoader.shouldInterceptRequest(request.url)
                }

                override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                    return !isTrustedAssetUri(request.url)
                }
            }
            webChromeClient = WebChromeClient()
            addJavascriptInterface(Bridge(), "SoundTofNative")
        }
        setContentView(webView)
        webView.loadUrl("https://appassets.androidplatform.net/assets/SoundTof-Standalone.html")
    }

    private fun restorePendingExport(savedInstanceState: Bundle?) {
        val fileName = savedInstanceState?.getString(STATE_EXPORT_FILE) ?: return
        if (!savedInstanceState.getBoolean(STATE_EXPORT_PICKER_OPEN) ||
            !fileName.startsWith(EXPORT_FILE_PREFIX) ||
            fileName.contains('/') || fileName.contains('\\')
        ) return
        val file = File(cacheDir, fileName)
        if (!file.isFile) return
        pendingSaveFile = file
        pendingSaveName = savedInstanceState.getString(STATE_EXPORT_NAME) ?: "soundtof-export.bin"
        pendingSaveMime = savedInstanceState.getString(STATE_EXPORT_MIME) ?: "application/octet-stream"
        exportPickerOpen = true
    }

    override fun onSaveInstanceState(outState: Bundle) {
        synchronized(saveLock) {
            if (exportPickerOpen) {
                outState.putString(STATE_EXPORT_FILE, pendingSaveFile?.name)
                outState.putString(STATE_EXPORT_NAME, pendingSaveName)
                outState.putString(STATE_EXPORT_MIME, pendingSaveMime)
                outState.putBoolean(STATE_EXPORT_PICKER_OPEN, true)
            }
        }
        super.onSaveInstanceState(outState)
    }

    inner class Bridge {
        @JavascriptInterface
        fun openImagePicker() {
            runOnUiThread { openImage.launch(arrayOf("image/*")) }
        }

        @JavascriptInterface
        fun beginSave(name: String, mime: String): Boolean {
            return try {
                synchronized(saveLock) {
                    if (saveOutput != null || pendingSaveFile != null || exportPickerOpen) {
                        error("An export is already in progress")
                    }
                    pendingSaveName = name.take(180).ifBlank { "soundtof-export.bin" }
                    pendingSaveMime = mime.take(120).ifBlank { "application/octet-stream" }
                    val file = File.createTempFile(EXPORT_FILE_PREFIX, ".tmp", cacheDir)
                    try {
                        saveOutput = FileOutputStream(file)
                        pendingSaveFile = file
                    } catch (error: IOException) {
                        if (file.exists() && !file.delete()) {
                            android.util.Log.w("SoundTof", "Unable to remove failed export file")
                        }
                        throw error
                    }
                    saveBytesWritten = 0
                }
                true
            } catch (error: Exception) {
                notifyBridgeError(error)
                false
            }
        }

        @JavascriptInterface
        fun appendSaveChunk(base64: String): Boolean {
            return try {
                require(base64.length <= MAX_BASE64_CHUNK_CHARS) { "Export chunk exceeds the transfer limit" }
                val chunk = Base64.decode(base64, Base64.NO_WRAP)
                synchronized(saveLock) {
                    val output = saveOutput ?: error("No active export")
                    require(saveBytesWritten + chunk.size <= MAX_EXPORT_BYTES) {
                        "Export exceeds the 64 MiB limit"
                    }
                    output.write(chunk)
                    saveBytesWritten += chunk.size
                }
                true
            } catch (error: Exception) {
                cancelSaveWithError(error)
                false
            }
        }

        @JavascriptInterface
        fun finishSave(): Boolean {
            return try {
                synchronized(saveLock) {
                    val output = saveOutput ?: error("No active export")
                    val file = pendingSaveFile
                    output.flush()
                    output.close()
                    saveOutput = null
                    if (file?.isFile != true) {
                        pendingSaveFile = null
                        error("Temporary export file is unavailable")
                    }
                    exportPickerOpen = true
                }
                runOnUiThread {
                    try {
                        val intent = Intent(Intent.ACTION_CREATE_DOCUMENT).apply {
                            addCategory(Intent.CATEGORY_OPENABLE)
                            type = pendingSaveMime
                            putExtra(Intent.EXTRA_TITLE, pendingSaveName)
                        }
                        createDocument.launch(intent)
                    } catch (error: Exception) {
                        cancelSaveWithError(error)
                    }
                }
                true
            } catch (error: Exception) {
                cancelSaveWithError(error)
                false
            }
        }

        @JavascriptInterface
        fun cancelSave() {
            synchronized(saveLock) {
                closeAndDeletePendingExport()
            }
        }

        private fun cancelSaveWithError(error: Exception) {
            synchronized(saveLock) {
                closeAndDeletePendingExport()
            }
            notifyBridgeError(error)
        }

        private fun closeAndDeletePendingExport() {
            try {
                saveOutput?.close()
            } catch (closeError: IOException) {
                android.util.Log.w("SoundTof", "Unable to close failed export stream", closeError)
            }
            saveOutput = null
            pendingSaveFile?.let { file ->
                if (file.exists() && !file.delete()) {
                    android.util.Log.w("SoundTof", "Unable to remove failed export file")
                }
            }
            pendingSaveFile = null
            exportPickerOpen = false
        }

        private fun notifyBridgeError(error: Exception) {
            val message = org.json.JSONObject.quote(error.message ?: "Export failed")
            webView.post { webView.evaluateJavascript("window.SoundTofAndroid?.receiveError($message)", null) }
        }
    }

    private val saveLock = Any()
    private var saveOutput: FileOutputStream? = null
    private var saveBytesWritten = 0L

    private fun isTrustedAssetUri(uri: Uri): Boolean =
        uri.scheme == "https" &&
            uri.host == "appassets.androidplatform.net" &&
            uri.port == -1 &&
            uri.path?.startsWith("/assets/") == true

    override fun onDestroy() {
        synchronized(saveLock) {
            try {
                saveOutput?.close()
            } catch (error: IOException) {
                android.util.Log.w("SoundTof", "Unable to close temporary export stream", error)
            }
            saveOutput = null
            if (!exportPickerOpen) {
                pendingSaveFile?.let { file ->
                    if (file.exists() && !file.delete()) {
                        android.util.Log.w("SoundTof", "Unable to remove incomplete export file")
                    }
                }
                pendingSaveFile = null
            }
        }
        webView.removeJavascriptInterface("SoundTofNative")
        webView.stopLoading()
        webView.destroy()
        io.shutdown()
        super.onDestroy()
    }

    companion object {
        private const val EXPORT_FILE_PREFIX = "soundtof-export-"
        private const val MAX_BASE64_CHUNK_CHARS = 64 * 1024
        private const val MAX_EXPORT_BYTES = 64L * 1024L * 1024L
        private const val STATE_EXPORT_FILE = "soundtof.export.file"
        private const val STATE_EXPORT_NAME = "soundtof.export.name"
        private const val STATE_EXPORT_MIME = "soundtof.export.mime"
        private const val STATE_EXPORT_PICKER_OPEN = "soundtof.export.picker"
    }
}
