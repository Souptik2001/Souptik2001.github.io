export const SITE_URL = (process.env.NEXT_PUBLIC_ORIGIN || 'https://souptik.dev').replace(/\/+$/, '');
export const AUTHOR_NAME = 'Souptik Datta';
export const SITE_NAME = AUTHOR_NAME;
export const AUTHOR_SLUG = 'souptik';
export const TWITTER_HANDLE = '@souptik_2001';
export const HOME_TITLE = "Souptik Datta | Souptik's Little Corner on the Internet";
export const DEFAULT_DESCRIPTION = 'Souptik Datta is a product engineer at TeamUpdraft, writing about WordPress, web engineering, DevOps, self-hosted hardware, FPV drones, and filmmaking.';

export const DEFAULT_IMAGE = {
	url: `${SITE_URL}/profile-google-photo.jpg`,
	width: 1200,
	height: 1200,
	alt: AUTHOR_NAME,
};

const PERSON_ID = `${SITE_URL}/#person`;
const WEBSITE_ID = `${SITE_URL}/#website`;

// Next's `asPath` can carry a query string or hash, neither of which belongs in a canonical URL.
// It is also `/index` for the homepage when Vercel regenerates it in the background.
export const getCanonicalUrl = (asPath = '/') => {
	const path = asPath.split(/[?#]/)[0].replace(/\/+$/, '').replace(/^\/index$/, '');

	return `${SITE_URL}${path}`;
}

const personSchema = {
	'@type': 'Person',
	'@id': PERSON_ID,
	name: AUTHOR_NAME,
	alternateName: 'Souptik',
	url: SITE_URL,
	image: DEFAULT_IMAGE.url,
	description: DEFAULT_DESCRIPTION,
	jobTitle: 'Product Engineer',
	worksFor: {
		'@type': 'Organization',
		name: 'TeamUpdraft',
		url: 'https://teamupdraft.com/',
	},
	knowsAbout: ['WordPress', 'Next.js', 'Web engineering', 'DevOps', 'Self-hosting', 'FPV drones', 'Filmmaking'],
	sameAs: [
		'https://github.com/Souptik2001',
		'https://www.linkedin.com/in/souptik-datta/',
		'https://www.youtube.com/@souptik2001',
		'https://www.instagram.com/souptik_2001/',
		'https://x.com/souptik_2001',
		'https://profiles.wordpress.org/souptik/',
		'https://bengaluru.wordcamp.org/2026/speaker/souptik-datta/',
		'https://souptik2001.itch.io/',
	],
};

const websiteSchema = {
	'@type': 'WebSite',
	'@id': WEBSITE_ID,
	url: SITE_URL,
	name: SITE_NAME,
	alternateName: ['Souptik', "Souptik's Little Corner on the Internet", "Souptik's Blog"],
	inLanguage: 'en-US',
	publisher: { '@id': PERSON_ID },
};

export const getHomeSchema = () => ({
	'@context': 'https://schema.org',
	'@graph': [websiteSchema, personSchema],
});

export const getProfileSchema = (path = `/user/${AUTHOR_SLUG}`) => ({
	'@context': 'https://schema.org',
	'@type': 'ProfilePage',
	url: `${SITE_URL}${path}`,
	mainEntity: personSchema,
});

export const getArticleSchema = ({ title, description, slug, publishedTime, modifiedTime, imageUrl, authorName, authorSlug }) => {
	const url = `${SITE_URL}/blog/${slug}`;

	return {
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'BlogPosting',
				'@id': `${url}#article`,
				headline: title,
				description: description || undefined,
				url,
				mainEntityOfPage: url,
				datePublished: publishedTime || undefined,
				dateModified: modifiedTime || publishedTime || undefined,
				image: imageUrl || DEFAULT_IMAGE.url,
				inLanguage: 'en-US',
				isPartOf: { '@id': WEBSITE_ID },
				author: authorSlug === AUTHOR_SLUG ? personSchema : { '@type': 'Person', name: authorName, url: `${SITE_URL}/user/${authorSlug}` },
				publisher: { '@id': PERSON_ID },
			},
			{
				'@type': 'BreadcrumbList',
				itemListElement: [
					{ '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
					{ '@type': 'ListItem', position: 2, name: 'Blogs', item: `${SITE_URL}/blogs` },
					{ '@type': 'ListItem', position: 3, name: title, item: url },
				],
			},
		],
	};
}
