from pathlib import Path
from time import sleep

from playwright.sync_api import sync_playwright


def main() -> None:
    profile = str(Path.cwd() / ".douyin-browser-profile")
    marker = Path.cwd() / ".douyin-browser-profile" / "login-session-ready.txt"
    marker.parent.mkdir(parents=True, exist_ok=True)

    with sync_playwright() as playwright:
        context = playwright.chromium.launch_persistent_context(
            user_data_dir=profile,
            headless=False,
            viewport={"width": 1440, "height": 900},
            locale="zh-CN",
        )
        page = context.pages[0] if context.pages else context.new_page()
        page.goto("https://www.douyin.com/search/AI%E6%95%B0%E5%AD%97%E4%BA%BA?type=video", wait_until="domcontentloaded")
        marker.write_text("login browser is open", encoding="utf-8")

        # Keep the browser open long enough for manual QR-code login.
        # Close the browser window yourself when login is finished.
        while True:
            sleep(5)


if __name__ == "__main__":
    main()
