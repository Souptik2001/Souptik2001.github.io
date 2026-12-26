import he from 'he';
import { NextSeo } from 'next-seo';
import { useRouter } from 'next/router';
import { DEFAULT_DESCRIPTION, DEFAULT_IMAGE, SITE_NAME, TWITTER_HANDLE, getCanonicalUrl } from '../../src/seo';

const Seo = ({
	seo,
	customPageTitle,
	customPageDescription,
	customSeoMeta,
	customPublishedTime,
	noindex = false,
}) => {

	const router = useRouter();
	const canonicalUrl = getCanonicalUrl(router?.asPath);

	// Yoast returns empty strings (not null) for unset fields, hence `||` instead of `??`.
	const title = he.decode(customPageTitle || seo?.title || SITE_NAME);
	const description = he.decode(customPageDescription || seo?.metaDesc || seo?.opengraphDescription || DEFAULT_DESCRIPTION);
	const ogTitle = he.decode(customSeoMeta?.title || seo?.opengraphTitle || title);
	const ogDescription = he.decode(customSeoMeta?.description || seo?.opengraphDescription || description);
	// Google picks the site name from these, so every page has to use the same one.
	const ogSiteName = SITE_NAME;
	const contentImage = customSeoMeta?.imageURL || seo?.opengraphImage?.sourceUrl;
	const isHidden = noindex || seo?.metaRobotsNoindex === 'noindex';

	return (
		<NextSeo
			title={title}
			description={description}
			// A canonical on a noindexed page sends search engines conflicting signals.
			canonical={isHidden ? undefined : canonicalUrl}
			noindex={isHidden}
			robotsProps={{ maxImagePreview: 'large', maxSnippet: -1, maxVideoPreview: -1 }}
			openGraph={{
				type: seo?.opengraphType || 'website',
				locale: seo?.opengraphLocale || 'en_US',
				title: ogTitle,
				description: ogDescription,
				url: canonicalUrl,
				site_name: ogSiteName,
				images: [ contentImage ? { url: contentImage } : DEFAULT_IMAGE ],
				article: {
					publishedTime: customPublishedTime || (seo?.opengraphPublishedTime ?? ''),
					modifiedTime: seo?.opengraphModifiedTime ?? ''
				}
			}}
			twitter={{
				handle: TWITTER_HANDLE,
				site: TWITTER_HANDLE,
				cardType: contentImage ? 'summary_large_image' : 'summary'
			}}
		/>
	);

}

export default Seo;
