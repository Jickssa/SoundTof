package org.soundtof.app

import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.webkit.WebViewAssetLoader
import java.io.ByteArrayOutputStream
import java.util.Base64

class MainActivity : AppCompatActivity() {
    private lateinit var webView: WebView
    private val openImage = registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri: Uri? ->
        if (uri != null) {
            contentResolver.takePersistableUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION)
            contentResolver.openInputStream(uri)?.use { input ->
                val out = ByteArrayOutputStream()
                val buf = ByteArray(64 * 1024)
                var total = 0
                while (true) {
                    val n = input.read(buf)
                    if (n <= 0) break
                    total += n
                    require(total <= 32 * 1024 * 1024) { "Image exceeds 32 MiB import limit" }
                    out.write(buf, 0, n)
                }
                val mime = contentResolver.getType(uri) ?: "image/jpeg"
                val b64 = Base64.getEncoder().encodeToString(out.toByteArray())
                webView.evaluateJavascript("window.SoundTofAndroid?.receiveImage('data:$mime;base64,$b64')", null)
            }
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        webView = WebView(this)
        webView.settings.javaScriptEnabled = true
        webView.settings.domStorageEnabled = false
        webView.settings.allowFileAccess = false
        webView.settings.allowContentAccess = false
        webView.webViewClient = WebViewClient()
        webView.webChromeClient = WebChromeClient()
        webView.addJavascriptInterface(Bridge(), "SoundTofNative")
        setContentView(webView)
        webView.loadUrl("file:///android_asset/SoundTof-Standalone.html")
    }

    inner class Bridge {
        @JavascriptInterface fun openImagePicker() { runOnUiThread { openImage.launch(arrayOf("image/*")) } }
    }

    override fun onDestroy() {
        webView.removeJavascriptInterface("SoundTofNative")
        webView.destroy()
        super.onDestroy()
    }
}
