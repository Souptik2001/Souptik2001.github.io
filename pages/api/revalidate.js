import { gql } from "@apollo/client";
import { isEmpty } from "lodash";
import client from "../../src/apollo/Client";
import { doesSlugMatchesCustomPage } from "../../src/helper-functions";

// Vercel can stop a function after 10 seconds, which is too short to refresh a post and all its lists.
export const config = {
	maxDuration: 60,
};

export default async function handler(req, res) {

	if (req.query.secret !== process.env.REVALIDATE_SECRET_TOKEN) {
		return res.status(401).json({ message: 'Invalid revalidate secret token' })
	}

	if (req.query.endpoint !== undefined) {

		try {

			try {
				await withRetry(() => res.revalidate(req.query.endpoint));
			} finally {
				// The lists read from WordPress, not from the page above, so they can be refreshed even if it failed.
				await revalidateLists(res, req.query.endpoint);
			}

			return res.json({ revalidated: true });

		} catch (err) {

			return res.status(500).send('Error revalidating');

		}

	}

	try {

		if(req.query.async !== undefined){

			revalidate_app(req, res);

			return res.json({
				completed: false,
				revalidated: true
			});

		}

		await revalidate_app(req, res);

		return res.json({
			completed: true,
			revalidated: true
		});

	} catch (err) {

		return res.status(500).send('Error revalidating');

	}

}

// A refresh can fail for a moment, e.g. when WordPress is slow to answer, so it is worth repeating.
async function withRetry(action, attempts = 3) {

	for (let attempt = 1; ; attempt++) {

		try {
			return await action();
		} catch (err) {

			if (attempt >= attempts) {
				throw err;
			}

			await new Promise((resolve) => setTimeout(resolve, attempt * 1000));

		}

	}

}

// Refreshes the lists a post appears in. A failure here must not fail the refresh of the post itself.
async function revalidateLists(res, endpoint) {

	const slug = endpoint.match(/^\/blog\/([^/]+)$/)?.[1];

	if (!slug) {
		return;
	}

	await Promise.all([
		revalidatePaths(res, ['/blogs']),
		getCategoryPaths(slug).then((paths) => revalidatePaths(res, paths)),
		getPostListPagePaths().then((paths) => revalidatePaths(res, paths)),
	]);

}

async function getCategoryPaths(slug) {

	try {

		const { data } = await withRetry(() => client.query({
			query: gql`
				query fetchPostCategories($slug: ID!) {
					post(id: $slug, idType: SLUG) {
						categories(first: 100) {
							nodes {
								slug
							}
						}
					}
				}
			`,
			variables: { slug },
			fetchPolicy: 'no-cache',
		}));

		return data?.post?.categories?.nodes?.map((category) => `/category/${category.slug}`) ?? [];

	} catch (err) {
		console.error('Could not fetch the categories to revalidate', err);
		return [];
	}

}

// Finds the pages that show a list of posts, e.g. Engineering Notes. All of them are refreshed, and not only
// the ones listing the post's current tags, because the post may have just been removed from a list.
async function getPostListPagePaths() {

	try {

		const { data } = await withRetry(() => client.query({
			query: gql`
				query fetchPostListPages {
					pages(first: 100) {
						nodes {
							slug
							blocksJSON
						}
					}
				}
			`,
			fetchPolicy: 'no-cache',
		}));

		return (data?.pages?.nodes ?? [])
			.filter(({ slug, blocksJSON }) => !doesSlugMatchesCustomPage(slug) && hasPostList(JSON.parse(blocksJSON ?? '[]')))
			.map(({ slug }) => `/${slug}`);

	} catch (err) {
		console.error('Could not fetch the pages to revalidate', err);
		return [];
	}

}

const hasPostList = (blocks) => blocks?.some((block) => block.name === 'core/query' || hasPostList(block.innerBlocks)) ?? false;

async function revalidatePaths(res, paths) {

	const results = await Promise.allSettled(paths.map((path) => withRetry(() => res.revalidate(path))));

	results.forEach((result, index) => {
		if (result.status === 'rejected') {
			console.error(`Could not revalidate ${paths[index]}`, result.reason);
		}
	});

}

async function revalidate_app(req, res) {

	await res.revalidate(`/`);
	await res.revalidate(`/blogs`);

	let blogs = await client.query({
		query: gql`
		query fetchPosts {
			posts(first: 10) {
				edges {
					node {
						slug
					}
				}
				pageInfo {
					endCursor
					hasNextPage
				}
			}
		}
		`
	});

	while( blogs?.data?.posts?.edges !== undefined ) {

		blogs?.data?.posts?.edges?.map(async (blog) => {
			await res.revalidate(`/blog/${blog?.node?.slug}`);
		});

		if ( blogs?.data?.posts?.pageInfo?.hasNextPage === false ) { break; }

		blogs = await client.query({
			query: gql`
			query fetchPosts {
				posts(first: 10, after: "${blogs?.data?.posts?.pageInfo?.endCursor}") {
					edges {
						node {
							slug
						}
					}
					pageInfo {
						endCursor
						hasNextPage
					}
				}
			}
			`
		});

	}

	let pages = await client.query({
		query: gql`
		query fetchPages {
			pages(first: 10) {
				edges {
					node {
						slug
					}
				}
				pageInfo {
					endCursor
					hasNextPage
				}
			}
		}
		`
	});

	while( pages?.data?.pages?.edges !== undefined ) {

		pages?.data?.pages?.edges?.map(async (page) => {
			if (!isEmpty(page?.node?.slug) && !doesSlugMatchesCustomPage(page?.node?.slug)) {
				await res.revalidate(`/${page?.node?.slug}`);
			}
		});

		if ( pages?.data?.pages?.pageInfo?.hasNextPage === false ) { break; }

		pages = await client.query({
			query: gql`
			query fetchPages {
				pages(first: 10, after: "${pages?.data?.pages?.pageInfo?.endCursor}") {
					edges {
						node {
							slug
						}
					}
					pageInfo {
						endCursor
						hasNextPage
					}
				}
			}
			`
		});

	}

	let users = await client.query({
		query: gql`
		  query fetchUsers {
			users(first: 10) {
			  edges {
				node {
				  slug
				}
			  }
			}
		  }
		`
	  });

	while( users?.data?.users?.edges !== undefined ) {

		users?.data?.users?.edges?.map(async (user) => {
			if (!isEmpty(user?.node?.slug)) {
				await res.revalidate(`/user/${user?.node?.slug}`);
			}
		});

		if ( users?.data?.users?.pageInfo?.hasNextPage === false ) { break; }

		users = await client.query({
			query: gql`
			query fetchUsers {
				users(first: 10, after: "${users?.data?.users?.pageInfo?.endCursor}") {
					edges {
						node {
							slug
						}
					}
					pageInfo {
						endCursor
						hasNextPage
					}
				}
			}
			`
		});

	}

}