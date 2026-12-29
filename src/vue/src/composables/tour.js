/*
 * This defines the site tour, which introduces users to the main features of the dashboard.
 *
 * Elements are located by their data-tour attributes. The tour changes routes and opens the general tools drawer as
 * needed, so each step describes the page state it requires and we wait for that state before highlighting anything.
 */

import { driver } from "driver.js"
import "driver.js/dist/driver.css"
import { nextTick, onBeforeUnmount, watch } from "vue"
import { useRoute, useRouter } from "vue-router"
import { useDisplay } from "vuetify"

import { getTools } from "@/router"
import { useUserStore } from "@/stores/user"

const GENERIC_TOOLS = "generic-tools"
const SEEN_KEY = "tour_seen"
const POLL_INTERVAL = 50 // milliseconds
const ELEMENT_TIMEOUT = 2000 // milliseconds

const dashboardTitle = import.meta.env.VITE_DASHBOARD_TITLE
const galaxyAlias = import.meta.env.VITE_GALAXY_ALIAS
const novaAlias = import.meta.env.VITE_NOVA_ALIAS

function buildSteps({ isDesktop, isLoggedIn, tools }) {
    const home = { name: "home" }
    const steps = [
        {
            route: home,
            popover: {
                title: "Welcome!",
                description: `This is a brief tour of the ${dashboardTitle}. You can leave at any time and replay it later from the "About This Dashboard" panel.`
            }
        },
        {
            route: home,
            element: '[data-tour="status"]',
            popover: {
                title: "System Status",
                description: `This banner shows whether ${galaxyAlias} is healthy. If something isn't working, hover over it for details.`
            }
        }
    ]

    const category = Object.keys(tools).find((key) => key !== GENERIC_TOOLS)
    if (category !== undefined) {
        const categoryRoute = { name: "category", params: { category } }

        steps.push(
            {
                route: home,
                element: '[data-tour="categories"]',
                popover: {
                    title: "Tool Categories",
                    description:
                        "Tools are grouped by technique. Select a category to see its tools. Next, we'll look inside one of them."
                }
            },
            {
                route: categoryRoute,
                element: '[data-tour="category-tools"] [data-tour="tool"]',
                popover: {
                    title: "Running Tools",
                    description: `${isLoggedIn ? "Press" : "After signing in, press"} Start to launch a tool. Once it's ready, you can open or stop it from here or from the list of running tools at the top of the page.`
                }
            },
            {
                route: categoryRoute,
                element: '[data-tour="category-tools"] [data-tour="auto-launch"]',
                popover: {
                    title: "Auto-Launch Links",
                    description:
                        "Use a tool often? This button copies a direct link that launches the tool and takes you straight to it. Save the link as a browser bookmark or desktop shortcut to skip the dashboard entirely."
                }
            }
        )
    }

    const generic = tools[GENERIC_TOOLS]
    if (generic?.tools?.length > 0 || generic?.prototype_tools?.length > 0) {
        steps.push(
            {
                route: home,
                element: '[data-tour="general-tools"] .v-btn',
                popover: {
                    title: "General-Purpose Tools",
                    description:
                        "Some tools are useful for every technique, so they aren't listed in any category. This button opens them from any page."
                }
            },
            {
                route: home,
                drawer: true,
                element: '[data-tour="general-tools-drawer"]',
                popover: {
                    title: "General-Purpose Tools",
                    description:
                        "Here they are! These tools work just like the ones in the categories, including auto-launch links.",
                    side: "left"
                }
            }
        )
    }

    if (isDesktop) {
        if (isLoggedIn) {
            steps.push({
                route: home,
                element: '[data-tour="preferences"]',
                popover: {
                    title: "Preferences",
                    description:
                        "You can choose to have tools open in a new tab automatically as soon as they're ready."
                }
            })
        } else {
            steps.push({
                route: home,
                element: '[data-tour="login"]',
                popover: {
                    title: "Sign In",
                    description: "You'll need to sign in here before you can run any tools."
                }
            })
        }

        steps.push(
            {
                route: home,
                element: '[data-tour="citation"]',
                popover: {
                    title: "Citations",
                    description: `If you use ${galaxyAlias} or ${novaAlias} in your work, you can find out how to cite them here.`
                }
            },
            {
                route: home,
                element: '[data-tour="report-issue"]',
                popover: {
                    title: "Report an Issue",
                    description: "If you run into a problem, let us know here."
                }
            },
            {
                route: home,
                element: '[data-tour="help"]',
                popover: {
                    title: "About This Dashboard",
                    description:
                        "Documentation and tutorials are available here. You can also replay this tour from this panel."
                }
            }
        )
    } else {
        steps.push({
            route: home,
            element: '[data-tour="menu"]',
            popover: {
                title: "Menu",
                description: `Everything else is in this menu: citations, issue reporting, documentation${isLoggedIn ? ", your running tools, and your preferences" : ""}. You can also replay this tour from "About This Dashboard".`
            }
        })
    }

    return steps
}

// Waits until the element exists and has stopped moving, since driver.js doesn't follow CSS transitions.
async function waitForElement(selector) {
    const deadline = Date.now() + ELEMENT_TIMEOUT
    let previous = null

    while (Date.now() < deadline) {
        const rect = document.querySelector(selector)?.getBoundingClientRect()
        const current = rect?.width > 0 ? [rect.x, rect.y, rect.width, rect.height].join() : null
        if (current !== null && current === previous) {
            return
        }
        previous = current

        await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL))
    }
}

/*
 * Must be called from the component that owns the general tools drawer. Returns a function that starts the tour.
 */
export function useTour(drawer) {
    const { mdAndUp } = useDisplay()
    const route = useRoute()
    const router = useRouter()
    const user = useUserStore()

    let tour = null
    let steps = []
    let moving = false

    async function showStep(index) {
        if (moving) {
            return
        }

        const step = steps[index]
        if (step === undefined) {
            tour.destroy()
            return
        }

        moving = true
        try {
            if (router.resolve(step.route).path !== route.path) {
                await router.push(step.route)
                // The drawer closes itself on navigation, so let that happen before we potentially open it.
                await nextTick()
            }
            drawer.value = step.drawer === true

            if (step.element) {
                await waitForElement(step.element)
            }

            // The user may have closed the tour while we were waiting.
            if (tour.isActive()) {
                tour.moveTo(index)
            } else {
                drawer.value = false
            }
        } finally {
            moving = false
        }
    }

    async function startTour() {
        if (tour?.isActive() || moving) {
            return
        }
        window.localStorage.setItem(SEEN_KEY, "true")

        steps = buildSteps({
            isDesktop: mdAndUp.value,
            isLoggedIn: user.is_logged_in,
            tools: getTools()
        })
        tour = driver({
            animate: !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
            disableActiveInteraction: true,
            popoverClass: "site-tour",
            showProgress: true,
            steps: steps.map(({ element, popover }) => ({ element, popover })),
            onDestroyed: () => {
                drawer.value = false
            },
            onNextClick: () => showStep(tour.getActiveIndex() + 1),
            onPrevClick: () => showStep(tour.getActiveIndex() - 1)
        })

        // The first step isn't attached to an element, so it only needs the correct route.
        await router.push(steps[0].route)
        tour.drive()
    }

    // Introduce new users to the dashboard. This is limited to the home page so that we never interrupt an auto-launch
    // link, and we skip it if Galaxy is unavailable since there would be nothing to show.
    watch(
        () => user.ready && route.name === "home",
        (ready) => {
            if (
                ready &&
                window.localStorage.getItem(SEEN_KEY) === null &&
                Object.keys(getTools()).length > 0
            ) {
                startTour()
            }
        },
        { immediate: true }
    )

    // If the user navigates on their own (e.g. with the back button), then the tour no longer matches the page.
    watch(
        () => route.path,
        () => {
            if (!moving && tour?.isActive()) {
                tour.destroy()
            }
        }
    )

    onBeforeUnmount(() => tour?.destroy())

    return startTour
}
