<template>
    <AIBadge>
        <template v-slot:badge>
            <svg xmlns="http://www.w3.org/2000/svg" width="150" height="28" viewBox="0 0 150 28">
                <rect width="150" height="28" rx="14" fill="#3A7D5E" />
                <g transform="translate(14,5.00) scale(0.7500)" fill="white">
                    <path
                        d="M18.0004 17V22H16.0004V17C16.0004 12.5487 18.6444 8.71498 22.4475 6.98352L23.2753 8.8047C20.1637 10.2213 18.0004 13.3581 18.0004 17ZM8.00045 17V22H6.00045V17C6.00045 13.3581 3.83723 10.2213 0.725586 8.8047L1.55339 6.98352C5.35651 8.71498 8.00045 12.5487 8.00045 17ZM12.0004 12C9.23902 12 7.00045 9.76142 7.00045 7C7.00045 4.23858 9.23902 2 12.0004 2C14.7619 2 17.0004 4.23858 17.0004 7C17.0004 9.76142 14.7619 12 12.0004 12ZM12.0004 10C13.6573 10 15.0004 8.65685 15.0004 7C15.0004 5.34315 13.6573 4 12.0004 4C10.3436 4 9.00045 5.34315 9.00045 7C9.00045 8.65685 10.3436 10 12.0004 10Z"
                    />
                </g>
                <text
                    x="38"
                    y="18.5"
                    font-family="-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif"
                    font-size="13"
                    font-weight="500"
                    fill="white"
                >
                    Scientist Verified
                </text>
            </svg>
        </template>
        <template v-slot:tooltip>
            Generative AI usage in the creation of this tool adheres to (TODO: our template) and
            follows best practices for usage of generative AI in scientific software.
        </template>
    </AIBadge>
</template>

<script setup>
import AIBadge from "@/components/badges/AIBadge.vue"
</script>
