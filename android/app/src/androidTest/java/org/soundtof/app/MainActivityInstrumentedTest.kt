package org.soundtof.app

import android.webkit.WebView
import androidx.test.core.app.ActivityScenario
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicReference

@RunWith(AndroidJUnit4::class)
class MainActivityInstrumentedTest {
    private fun findWebView(scenario: ActivityScenario<MainActivity>): WebView {
        val result = AtomicReference<WebView?>()
        scenario.onActivity { activity ->
            val root = activity.window.decorView
            fun visit(view: android.view.View): WebView? {
                if (view is WebView) return view
                if (view is android.view.ViewGroup) {
                    for (i in 0 until view.childCount) visit(view.getChildAt(i))?.let { return it }
                }
                return null
            }
            result.set(visit(root))
        }
        return requireNotNull(result.get()) { "Activity WebView not found" }
    }

    private fun evaluate(webView: WebView, script: String): String {
        val latch = CountDownLatch(1)
        val result = AtomicReference<String>()
        InstrumentationRegistry.getInstrumentation().runOnMainSync {
            webView.evaluateJavascript(script) {
                result.set(it)
                latch.countDown()
            }
        }
        assertTrue("JavaScript evaluation timed out", latch.await(10, TimeUnit.SECONDS))
        return result.get().orEmpty()
    }

    private fun waitForPage(webView: WebView) {
        val deadline = System.currentTimeMillis() + 20_000
        var state = ""
        while (System.currentTimeMillis() < deadline) {
            state = evaluate(webView, "document.readyState")
            if (state == "\"complete\"") return
            Thread.sleep(100)
        }
        assertEquals("\"complete\"", state)
    }

    @Test
    fun loadsLocalHtmlAndDspRuntimeWithoutNetwork() {
        ActivityScenario.launch(MainActivity::class.java).use { scenario ->
            val webView = findWebView(scenario)
            waitForPage(webView)
            val title = evaluate(webView, "document.title")
            assertTrue(title.contains("SoundTof"))
            val engine = evaluate(webView, "typeof window.SoundTofDSP + ':' + typeof window.SoundTofDSP.renderAudio")
            assertEquals("\"object:function\"", engine)
            val origin = evaluate(webView, "location.origin")
            assertEquals("\"https://appassets.androidplatform.net\"", origin)
        }
    }

    @Test
    fun bridgeExposesOnlyExpectedPublicMethods() {
        ActivityScenario.launch(MainActivity::class.java).use { scenario ->
            val webView = findWebView(scenario)
            waitForPage(webView)
            val bridge = evaluate(webView, "typeof window.SoundTofNative.openImagePicker + ':' + typeof window.SoundTofNative.beginSave + ':' + typeof window.SoundTofNative.finishSave")
            assertEquals("\"function:function:function\"", bridge)
            val forbidden = evaluate(webView, "typeof window.SoundTofNative.getFiles + ':' + typeof window.SoundTofNative.eval")
            assertEquals("\"undefined:undefined\"", forbidden)
        }
    }

    @Test
    fun outsideNavigationIsNotAllowed() {
        ActivityScenario.launch(MainActivity::class.java).use { scenario ->
            val webView = findWebView(scenario)
            waitForPage(webView)
            val initialOrigin = evaluate(webView, "location.origin")
            evaluate(webView, "window.location.href='https://example.invalid'; 'attempted'")
            Thread.sleep(750)
            val currentOrigin = evaluate(webView, "location.origin")
            assertEquals(initialOrigin, currentOrigin)
            assertTrue(currentOrigin.contains("appassets.androidplatform.net"))
        }
    }
}

    @Test
    fun bridgeRejectsInvalidMimeAndUnalignedBase64() {
        ActivityScenario.launch(MainActivity::class.java).use { scenario ->
            scenario.onActivity { activity ->
                val bridge = activity.Bridge()
                var mimeRejected = false
                try {
                    bridge.beginSave("soundtof.wav", "audio")
                } catch (_: IllegalArgumentException) {
                    mimeRejected = true
                }
                assertTrue("MIME without a type/subtype separator must be rejected", mimeRejected)

                bridge.beginSave("soundtof.wav", "audio/wav")
                var base64Rejected = false
                try {
                    bridge.appendSaveChunk("abc")
                } catch (_: IllegalArgumentException) {
                    base64Rejected = true
                }
                assertTrue("Unaligned Base64 chunk must be rejected", base64Rejected)
                bridge.appendSaveChunk("AQID")
            }
        }
    }
