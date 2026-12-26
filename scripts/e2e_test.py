import asyncio, json, sys
from playwright.async_api import async_playwright

BASE = "http://localhost:4000"

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(args=[
            "--use-fake-ui-for-media-stream",
            "--use-fake-device-for-media-stream",
            "--autoplay-policy=no-user-gesture-required",
        ])
        ctx1 = await browser.new_context(permissions=["microphone"])
        ctx2 = await browser.new_context(permissions=["microphone"])
        p1 = await ctx1.new_page()
        p2 = await ctx2.new_page()
        errors = []
        for pg, name in ((p1, "u1"), (p2, "u2")):
            pg.on("pageerror", lambda e, n=name: errors.append(f"{n}: {e}"))
            pg.on("console", lambda m, n=name: errors.append(f"{n} console: {m.text}") if m.type == "error" else None)

        # --- signup user 1 ---
        await p1.goto(BASE + "/signup")
        await p1.fill("#username", "sara_test")
        await p1.fill("#displayName", "Sara Test")
        await p1.fill("#email", "sara@test.com")
        await p1.fill("#password", "secret123")
        await p1.click("button[type=submit]")
        await p1.wait_for_url("**/rooms", timeout=10000)
        print("u1 signed up, at", p1.url)

        # --- signup user 2 ---
        await p2.goto(BASE + "/signup")
        await p2.fill("#username", "hamza_test")
        await p2.fill("#displayName", "Hamza Test")
        await p2.fill("#email", "hamza@test.com")
        await p2.fill("#password", "secret123")
        await p2.click("button[type=submit]")
        await p2.wait_for_url("**/rooms", timeout=10000)
        print("u2 signed up")

        # --- u1 creates room ---
        await p1.click("text=+ New room")
        await p1.fill("#room-name", "Chai Adda")
        await p1.fill("#room-topic", "Late night talks")
        await p1.fill("#room-desc", "Test room for e2e")
        await p1.click("button:has-text('Create room')")
        await p1.wait_for_url("**/rooms/*", timeout=10000)
        room_url = p1.url
        print("room created:", room_url)

        # --- u1 joins voice ---
        await p1.click("button:has-text('Join voice')")
        await p1.wait_for_selector("text=Live", timeout=10000)
        print("u1 joined voice")

        # --- u2 opens room and joins ---
        await p2.goto(room_url)
        await p2.wait_for_selector("text=Join voice", timeout=10000)
        await p2.click("button:has-text('Join voice')")
        await p2.wait_for_selector("text=Live", timeout=10000)
        print("u2 joined voice")

        await asyncio.sleep(4)

        # check peer connections on both
        for pg, name in ((p1, "u1"), (p2, "u2")):
            state = await pg.evaluate("""() => {
                const els = [...document.querySelectorAll('.participant')].map(e => e.innerText.replace(/\\n/g,' | '));
                return { participants: els, audioEls: document.querySelectorAll('audio').length };
            }""")
            print(name, json.dumps(state, ensure_ascii=False))

        # check WebRTC connection state via RTCPeerConnection count is not accessible; check audio elements
        # --- u1 calls u2 ---
        await p1.click("button:has-text('📞 Call')")
        await p2.wait_for_selector("text=Incoming voice call", timeout=8000)
        print("u2 sees incoming call")
        await p2.click("button[aria-label=Accept]")
        await asyncio.sleep(3)
        st1 = await p1.inner_text(".call-status")
        st2 = await p2.inner_text(".call-status")
        print("call status u1:", st1, "| u2:", st2)

        await p1.screenshot(path="/tmp/rooh_call.png")
        await p1.click("button[aria-label='Hang up']")
        await asyncio.sleep(1)
        await p1.screenshot(path="/tmp/rooh_room.png")
        await p1.goto(BASE + "/rooms")
        await p1.screenshot(path="/tmp/rooh_rooms.png")
        await p1.goto(BASE + "/profile")
        await p1.screenshot(path="/tmp/rooh_profile.png")

        print("ERRORS:", errors[:10])
        await browser.close()

asyncio.run(main())
