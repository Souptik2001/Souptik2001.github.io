import { gql } from '@apollo/client';
import client from '../apollo/Client';

const POSTS_QUERY = gql`
	query fetchSeoPosts($after: String) {
		posts(first: 100, after: $after) {
			nodes {
				slug
				title
				modifiedGmt
				seo {
					metaDesc
					opengraphDescription
				}
			}
			pageInfo {
				endCursor
				hasNextPage
			}
		}
	}
`;

export const fetchAllPosts = async () => {
	const posts = [];
	let after = null;

	do {
		// The shared client caches in memory, which would serve stale lists from a warm server.
		const { data } = await client.query({ query: POSTS_QUERY, variables: { after }, fetchPolicy: 'no-cache' });

		posts.push(...data.posts.nodes);
		after = data.posts.pageInfo.hasNextPage ? data.posts.pageInfo.endCursor : null;
	} while (after);

	return posts;
}
