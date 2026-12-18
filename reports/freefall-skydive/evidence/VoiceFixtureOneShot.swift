import AppKit

final class Fixture: NSObject, NSApplicationDelegate {
    private var window: NSWindow?
    private let status = NSTextField(labelWithString: "Waiting for click")
    private var count = 0
    private weak var testButton: NSButton?
    private let log = Bundle.main.bundleURL.deletingLastPathComponent().appendingPathComponent("voice-fixture-one-shot-events.jsonl")

    func applicationDidFinishLaunching(_ notification: Notification) {
        let view = NSView(frame: NSRect(x: 0, y: 0, width: 520, height: 260))
        status.frame = CGRect(x: 48, y: 183, width: 410, height: 32)
        status.font = .systemFont(ofSize: 24)
        view.addSubview(status)
        let target = NSButton(title: "Blue button", target: self, action: #selector(recordClick))
        target.frame = CGRect(x: 48, y: 92, width: 170, height: 48)
        target.bezelColor = .systemBlue
        view.addSubview(target)
        testButton = target
        let fixtureWindow = NSWindow(contentRect: view.frame, styleMask: [.titled, .closable], backing: .buffered, defer: false)
        fixtureWindow.title = "Freefall Voice Fixture One Shot"
        fixtureWindow.contentView = view
        fixtureWindow.center()
        fixtureWindow.makeKeyAndOrderFront(nil)
        window = fixtureWindow
        NSApp.activate(ignoringOtherApps: true)
        record("ready")
    }

    @objc private func recordClick() {
        guard count == 0 else {
            record("duplicate-action-ignored")
            return
        }
        count = 1
        testButton?.isEnabled = false
        testButton?.title = "Done"
        status.stringValue = "Task complete: clicked once"
        record("blue-button-click")
    }

    private func record(_ event: String) {
        let entry: [String: Any] = ["event": event, "unixSeconds": Date().timeIntervalSince1970, "systemUptimeSeconds": ProcessInfo.processInfo.systemUptime, "count": count]
        do {
            let data = try JSONSerialization.data(withJSONObject: entry, options: [.sortedKeys]) + Data([10])
            if !FileManager.default.fileExists(atPath: log.path) {
                try data.write(to: log)
                return
            }
            let handle = try FileHandle(forWritingTo: log)
            defer { try? handle.close() }
            try handle.seekToEnd()
            try handle.write(contentsOf: data)
        } catch {
            NSLog("Fixture event log failed: %@", String(describing: error))
        }
    }
}

let app = NSApplication.shared
let fixture = Fixture()
app.delegate = fixture
app.setActivationPolicy(.regular)
app.run()
