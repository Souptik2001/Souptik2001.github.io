import { extendTheme } from "@chakra-ui/react";

export const theme = extendTheme({
	shadows: {
		outline: "0 0 0 2px var(--site-accent)",
	},
	colors: {
		primary: {
			1: "#D67648",
			2: "#589E71",
			3: "#DEB64F",
			4: "#B472CC",
		},
		neutral: {
			1: "#000000",
			2: "#666666",
			3: "#FFFFFF",
		},
	},
	styles: {
		global: {
			body: {
				background: "var(--site-bg)",
				color: "var(--site-text)",
				isolation: "isolate",
			},
		},
	},
	fonts: {
		heading: 'DM Sans, sans-serif',
		body: 'DM Sans, sans-serif',
	  },
});
