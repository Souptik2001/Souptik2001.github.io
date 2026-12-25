const frontendUrl = process.env.NEXT_PUBLIC_ORIGIN || 'https://souptik.dev';
const robotsTxtPolicies = [
	(process.env.DISALLOW_INDEXING !== undefined) ? { userAgent: '*', disallow: '/' } : { userAgent: '*', allow: '/' }
];

module.exports = {
	siteUrl: frontendUrl,
	generateRobotsTxt: true,
	// The build time is not a content modification date. Posts get their real one from posts-sitemap.xml.
	autoLastmod: false,
	exclude: [
		'/blog/*', // Listed in posts-sitemap.xml.
		'/posts-sitemap.xml',
		'/llms.txt',
		'/newsletter-subscribe',
		'/category/uncategorized',
		'/user/*',
	],
	additionalPaths: async () => [{ loc: '/user/souptik' }],
	robotsTxtOptions: {
		policies: robotsTxtPolicies,
		additionalSitemaps: [`${frontendUrl}/posts-sitemap.xml`]
	}
};
