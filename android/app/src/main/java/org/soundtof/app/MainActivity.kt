package org.soundtof.app

import android.content.Intent
import android.net.Uri
import android.os.Bundle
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
import java.util.Base64

class MainActivity : ComponentActivity() {
    private lateinit var webView: WebView
    private lateinit var assetLoader: WebViewAssetLoader

    private val openImage = registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri: Uri? ->
        if (uri == null) return@registerForActivityResult
        try {
            try {
                contentResolver.takePersistableUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION)
            } catch (_: SecurityException) {
                // Some document providers grant a temporary read permission only.
            }
            val encoded = contentResolver.openInputStream(uri)?.use { input ->
                val out = ByteArrayOutputStream()
                val buffer = ByteArray(48 * 1024)
                var total = 0
                while (true) {
                    val count = input.read(buffer)
                    if (count < 0) break
                    total += count
                    require(total <= 32 * 1024 * 1024) { "Image exceeds the 32 MiB import limit" }
                    out.write(buffer, 0, count)
                }
                val mime = contentResolver.getType(uri) ?: "image/jpeg"
                "data:$mime;base64," + Base64.getEncoder().encodeToString(out.toByteArray())
            } ?: error("Unable to read selected image")
            val js = "window.SoundTofAndroid?.receiveImage(" + org.json.JSONObject.quote(encoded) + ")"
            webView.post { webView.evaluateJavascript(js, null) }
        } catch (error: Exception) {
            val message = org.json.JSONObject.quote(error.message ?: "Image import failed")
            webView.post { webView.evaluateJavascript("window.SoundTofAndroid?.receiveError($message)", null) }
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
                    // Only the local app origin is navigable.
                    return request.url.host != "appassets.androidplatform.net"
                }
            }
            webChromeClient = WebChromeClient()
            addJavascriptInterface(Bridge(), "SoundTofNative")
        }
        setContentView(webView)
        webView.loadUrl("https://appassets.androidplatform.net/assets/SoundTof-Standalone.html")
    }

    inner class Bridge {
        @JavascriptInterface
        fun openImagePicker() {
            runOnUiThread { openImage.launch(arrayOf("image/*")) }
        }
    }

    override fun onDestroy() {
        webView.removeJavascriptInterface("SoundTofNative")
        webView.stopLoading()
        webView.destroy()
        super.onDestroy()
    }
}
