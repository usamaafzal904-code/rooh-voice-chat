import asyncio, json
from playwright.async_api import async_playwright

BASE = "http://localhost:4000"

INIT = """
window.__pcs = [];
const Orig = window.RTCPeerConnection;
window.RTCPeerConnection = function(...args) {
  const pc = new Orig(...args);
  window.__pcs.push(pc);
  return pc;
};
window.RTCPeerConnection.prototype = Orig.prototype;
"""

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(args=[
            "--use-fake-ui-for-media-stream",
            "--use-fake-device-for-media-stream",
            "--autoplay-policy=no-user-gesture-required",
        ])
        ctx1 = await browser.new_context(permissions=["microphone"])
        ctx2 = await browser.new_context(permissions=["microphone"])
        await ctx1.add_init_script(INIT)
        await ctx2.add_init_script(INIT)
        p1 = await ctx1.new_page()
        p2 = await ctx2.new_page()

        # login existing users
        for pg, ident in ((p1, "sara_test"), (p2, "hamza_test")):
            await pg.goto(BASE + "/login")
            await pg.fill("#identifier", ident)
            await pg.fill("#password", "secret123")
            await pg.click("button[type=submit]")
            await pg.wait_for_url("**/rooms", timeout=10000)

        await p1.goto(BASE + "/rooms/1")
        await p1.click("button:has-text('Join voice')")
        await p1.wait_for_selector("text=Live", timeout=10000)
        await p2.goto(BASE + "/rooms/1")
        await p2.click("button:has-text('Join voice')")
        await p2.wait_for_selector("text=Live", timeout=10000)
        await asyncio.sleep(5)

        for pg, name in ((p1, "u1"), (p2, "u2")):
            res = await pg.evaluate("""() => window.__pcs.map(pc => ({
                conn: pc.connectionState, ice: pc.iceConnectionState,
                senders: pc.getSenders().length, receivers: pc.getReceivers().length,
                remoteTracks: pc.getReceivers().filter(r => r.track && r.track.readyState === 'live').length
            }))""")
            print(name, json.dumps(res))

        # 1-on-1 call
        await p1.click("button:has-text('📞 Call')")
        await p2.wait_for_selector("text=Incoming voice call", timeout=8000)
        await p2.click("button[aria-label=Accept]")
        await asyncio.sleep(4)
        for pg, name in ((p1, "u1"), (p2, "u2")):
            res = await pg.evaluate("""() => window.__pcs.map(pc => ({conn: pc.connectionState, ice: pc.iceConnectionState}))""")
            print("call", name, json.dumps(res))
        await browser.close()

asyncio.run(main())
