"""RUN_SHEET section 15: the site tour."""

from typing import List

from playwright.sync_api import Page, ViewportSize, expect

from tests.conftest import Dashboard
from tests.support.locators import HELP_ICON, MENU_ICON, icon_button
from tests.support.tools import panel_without_generic_tools

MOBILE_VIEWPORT = ViewportSize(width=600, height=900)
POPOVER = ".driver-popover"
# driver.js marks the element it is highlighting with this class.
HIGHLIGHTED = ".driver-active-element"

INTRO_STEPS = ["Welcome!", "System Status", "Tool Categories", "Running Tools", "Auto-Launch Links"]
GENERAL_TOOLS_STEPS = ["General-Purpose Tools", "General-Purpose Tools"]
HEADER_STEPS = ["Citations", "Report an Issue", "About This Dashboard"]

# The data-tour value each step should highlight. The welcome step has no element.
TARGETS = {
    "System Status": "status",
    "Tool Categories": "categories",
    "Running Tools": "tool",
    "Auto-Launch Links": "auto-launch",
    "Preferences": "preferences",
    "Sign In": "login",
    "Citations": "citation",
    "Report an Issue": "report-issue",
    "About This Dashboard": "help",
    "Menu": "menu",
}


def expect_step(page: Page, number: int, titles: List[str]) -> None:
    """Assert that the 1-indexed step ``number`` is showing and highlights the right element."""
    title = titles[number - 1]
    expect(page.locator(".driver-popover-progress-text")).to_have_text(f"{number} of {len(titles)}")
    expect(page.locator(".driver-popover-title")).to_have_text(title)

    if title in TARGETS:
        expect(page.locator(HIGHLIGHTED)).to_have_attribute("data-tour", TARGETS[title])
        expect(page.locator(HIGHLIGHTED)).to_be_in_viewport()


def click_next(page: Page) -> None:
    page.locator(".driver-popover-next-btn").click()


def advance_to(page: Page, number: int, titles: List[str]) -> None:
    """Step forward from the first step to ``number``, checking every step along the way."""
    expect_step(page, 1, titles)
    for current in range(2, number + 1):
        click_next(page)
        expect_step(page, current, titles)


def finish(page: Page, titles: List[str]) -> None:
    """Walk through the entire tour and check that it leaves the home page usable."""
    advance_to(page, len(titles), titles)
    click_next(page)

    expect(page.locator(POPOVER)).to_have_count(0)
    expect(page.get_by_text("Welcome to the NOVA Dashboard")).to_be_visible()
    expect(page.locator(".v-navigation-drawer--active")).to_have_count(0)


def test_15_1_starts_only_on_the_first_visit(dashboard: Dashboard) -> None:
    """15.1 The tour starts by itself once, and not again after a reload."""
    page = dashboard.open("", first_visit=True)

    expect(page.locator(".driver-popover-title")).to_have_text("Welcome!")
    page.locator(".driver-popover-close-btn").click()
    expect(page.locator(POPOVER)).to_have_count(0)

    page.reload(wait_until="domcontentloaded")
    expect(page.get_by_text("Welcome to the NOVA Dashboard")).to_be_visible()
    page.wait_for_timeout(500)
    expect(page.locator(POPOVER)).to_have_count(0)


def test_15_2_does_not_start_away_from_home(dashboard: Dashboard) -> None:
    """15.2 A first visit to an auto-launch link or category page is not interrupted."""
    page = dashboard.open("launch/nova_reconstruct", first_visit=True)
    dashboard.wait_for_launch("nova_reconstruct")
    expect(page.locator(POPOVER)).to_have_count(0)

    page.goto("imaging", wait_until="domcontentloaded")
    expect(page.get_by_text("Imaging Applications")).to_be_visible()
    page.wait_for_timeout(500)
    expect(page.locator(POPOVER)).to_have_count(0)


def test_15_3_full_tour_logged_in(dashboard: Dashboard) -> None:
    """15.3 Every step highlights its element, and the tour ends back on the home page."""
    page = dashboard.open("", first_visit=True)

    finish(page, [*INTRO_STEPS, *GENERAL_TOOLS_STEPS, "Preferences", *HEADER_STEPS])
    assert dashboard.console_errors == []


def test_15_4_full_tour_logged_out(dashboard: Dashboard) -> None:
    """15.4 Logged-out users are shown where to sign in instead of the preferences."""
    page = dashboard.open("", logged_in=False, first_visit=True)

    finish(page, [*INTRO_STEPS, *GENERAL_TOOLS_STEPS, "Sign In", *HEADER_STEPS])


def test_15_5_previous_returns_to_the_category_page(dashboard: Dashboard) -> None:
    """15.5 Stepping backwards restores the page that the earlier step describes."""
    page = dashboard.open("", first_visit=True)
    titles = [*INTRO_STEPS, *GENERAL_TOOLS_STEPS, "Preferences", *HEADER_STEPS]

    advance_to(page, 6, titles)
    expect(page.locator(HIGHLIGHTED)).to_contain_class("v-btn")
    page.locator(".driver-popover-prev-btn").click()

    expect_step(page, 5, titles)
    expect(page.get_by_text("Imaging Applications")).to_be_visible()


def test_15_6_closing_the_tour_closes_the_drawer(dashboard: Dashboard) -> None:
    """15.6 Leaving the tour on the drawer step does not leave the drawer open."""
    page = dashboard.open("", first_visit=True)

    advance_to(page, 7, [*INTRO_STEPS, *GENERAL_TOOLS_STEPS, "Preferences", *HEADER_STEPS])
    expect(page.locator(HIGHLIGHTED)).to_have_attribute("data-tour", "general-tools-drawer")
    expect(page.locator(HIGHLIGHTED).get_by_text("Notebook", exact=False).first).to_be_in_viewport()
    page.keyboard.press("Escape")

    expect(page.locator(POPOVER)).to_have_count(0)
    expect(page.locator(".v-navigation-drawer--active")).to_have_count(0)
    page.get_by_text("Imaging", exact=True).click()
    expect(page.get_by_text("Imaging Applications")).to_be_visible()


def test_15_7_replay_from_the_help_panel(dashboard: Dashboard) -> None:
    """15.7 The Help panel restarts the tour from any page."""
    page = dashboard.open("spectroscopy")

    icon_button(page, HELP_ICON).click()
    page.get_by_role("button", name="Take a Tour", exact=True).click()

    expect(page.locator(".driver-popover-title")).to_have_text("Welcome!")
    expect(page.get_by_text("Welcome to the NOVA Dashboard")).to_be_visible()
    expect(page.get_by_text("Acknowledgement Statement")).to_be_hidden()


def test_15_8_mobile_tour(dashboard: Dashboard) -> None:
    """15.8 On mobile the menus close for the tour, which then points at the hamburger menu."""
    dashboard.page.set_viewport_size(MOBILE_VIEWPORT)
    page = dashboard.open("")

    icon_button(page, MENU_ICON).click()
    page.get_by_text("About This Dashboard").click()
    page.get_by_role("button", name="Take a Tour", exact=True).click()

    expect(page.locator(".driver-popover-title")).to_have_text("Welcome!")
    expect(page.get_by_text("0 Running Tools")).to_be_hidden()
    finish(page, [*INTRO_STEPS, *GENERAL_TOOLS_STEPS, "Menu"])


def test_15_9_not_offered_while_auto_launching(dashboard: Dashboard) -> None:
    """15.9 The tour would navigate away from a launch, so the Help panel doesn't offer it there."""
    page = dashboard.open("launch/nova_reconstruct")

    icon_button(page, HELP_ICON).click()

    expect(page.get_by_text("Acknowledgement Statement")).to_be_visible()
    expect(page.get_by_role("button", name="Take a Tour", exact=True)).to_have_count(0)


def test_15_10_skips_general_tools_when_there_are_none(dashboard: Dashboard) -> None:
    """15.10 Without general tools there is no button to point at, so those steps are left out."""
    page = dashboard.open("", panel=panel_without_generic_tools(), first_visit=True)

    finish(page, [*INTRO_STEPS, "Preferences", *HEADER_STEPS])


def test_15_11_browser_back_closes_the_tour(dashboard: Dashboard) -> None:
    """15.11 Navigating manually ends the tour rather than leaving it on the wrong page."""
    page = dashboard.open("", first_visit=True)

    advance_to(page, 4, [*INTRO_STEPS, *GENERAL_TOOLS_STEPS, "Preferences", *HEADER_STEPS])
    page.go_back()

    expect(page.get_by_text("Welcome to the NOVA Dashboard")).to_be_visible()
    expect(page.locator(POPOVER)).to_have_count(0)
