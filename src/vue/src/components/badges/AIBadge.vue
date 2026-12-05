<template>
    <v-tooltip>
        <slot name="tooltip">Generative AI was used in the creation of this tool.</slot>
        <template v-slot:activator="{ props }">
            <slot name="badge" v-bind="props">
                <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="100"
                    height="28"
                    viewBox="0 0 100 28"
                >
                    <rect width="100" height="28" rx="14" fill="#3A7D5E" />
                    <text
                        x="14"
                        y="18.5"
                        font-family="-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif"
                        font-size="13"
                        font-weight="500"
                        fill="white"
                    >
                        AI Assisted
                    </text>
                </svg>
            </slot>
        </template>
    </v-tooltip>
</template>
