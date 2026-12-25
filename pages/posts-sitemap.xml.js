import { getServerSideSitemapLegacy } from 'next-sitemap';
import { fetchAllPosts } from '../src/seo/posts';
import { SITE_URL } from '../src/seo';

// Rendered on request, so posts published through on-demand revalidation show up without a rebuild.
export async function getServerSideProps(ctx) {
	const posts = await fetchAllPosts();

	ctx.res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');

	return getServerSideSitemapLegacy(ctx, posts.map((post) => ({
		loc: `${SITE_URL}/blog/${post.slug}`,
		lastmod: `${post.modifiedGmt}Z`,
	})));
}

export default function PostsSitemap() {}
