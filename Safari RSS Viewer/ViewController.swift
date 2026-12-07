//
//  ViewController.swift
//  Safari RSS Viewer
//
//  Created by Fahad Jamil on 18/11/2026.
//

import Cocoa
import SafariServices
import WebKit

let extensionBundleIdentifier = "com.example.SafariRSSViewer.Extension"

class ViewController: NSViewController, WKNavigationDelegate, WKScriptMessageHandler {

    @IBOutlet var webView: WKWebView!

    override func viewDidLoad() {
        super.viewDidLoad()

        self.webView.navigationDelegate = self

        self.webView.configuration.userContentController.add(self, name: "controller")

        self.webView.loadFileURL(Bundle.main.url(forResource: "Main", withExtension: "html")!, allowingReadAccessTo: Bundle.main.resourceURL!)

        NotificationCenter.default.addObserver(forName: NSApplication.didBecomeActiveNotification, object: nil, queue: .main) { [weak self] _ in
            self?.showExtensionState()
        }
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        showExtensionState()
    }

    // The state can change while the app is in the background, for example in Safari Settings.
    func showExtensionState() {
        SFSafariExtensionManager.getStateOfSafariExtension(withIdentifier: extensionBundleIdentifier) { (state, error) in
            let enabled = state.map { String($0.isEnabled) } ?? "null"
            DispatchQueue.main.async {
                self.webView.evaluateJavaScript("show(\(enabled))")
            }
        }
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? String else { return }

        if body == "open-preferences" {
            SFSafariApplication.showPreferencesForExtension(withIdentifier: extensionBundleIdentifier) { error in
                DispatchQueue.main.async {
                    NSApplication.shared.terminate(nil)
                }
            }
        } else if body.hasPrefix("open-url:"), let url = URL(string: String(body.dropFirst("open-url:".count))), url.scheme == "https" {
            NSWorkspace.shared.open(url)
        }
    }

}
