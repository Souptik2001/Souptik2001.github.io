import he from 'he';
import StripTags from '../src/escaping/StripTags';
import { AUTHOR_NAME, AUTHOR_SLUG, DEFAULT_DESCRIPTION, SITE_URL } from '../src/seo';
import { fetchAllPosts } from '../src/seo/posts';

const oneLine = (text) => StripTags(text ?? '').replace(/\s+/g, ' ').trim();

export async function getServerSideProps({ res }) {
	const posts = await fetchAllPosts();

	const lines = [
		`# ${AUTHOR_NAME}`,
		'',
		`> ${DEFAULT_DESCRIPTION}`,
		'',
		'## Pages',
		'',
		`- [Home](${SITE_URL}): Introduction, recent posts, and career journey`,
		`- [About the author](${SITE_URL}/user/${AUTHOR_SLUG}): Author profile`,
		`- [Engineering Notes](${SITE_URL}/engineering-notes): Software engineering`,
		`- [Tiny Machines](${SITE_URL}/tiny-machines): Hardware and self-hosting`,
		`- [FPV Logbook](${SITE_URL}/fpv-logbook): FPV drones`,
		`- [Frames & Stories](${SITE_URL}/frames-and-stories): Photography and filmmaking`,
		'',
		'## Blog posts',
		'',
		...posts.map((post) => {
			const summary = oneLine(he.decode(post.seo?.metaDesc || post.seo?.opengraphDescription || ''));

			return `- [${oneLine(post.title)}](${SITE_URL}/blog/${post.slug})${summary ? `: ${summary}` : ''}`;
		}),
		'',
	];

	res.setHeader('Content-Type', 'text/plain; charset=utf-8');
	res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
	res.write(lines.join('\n'));
	res.end();

	return { props: {} };
}

export default function LlmsTxt() {}
