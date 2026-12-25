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
		// Always read the current list, never the client's in-memory copy.
		const { data } = await client.query({ query: POSTS_QUERY, variables: { after }, fetchPolicy: 'no-cache' });

		posts.push(...data.posts.nodes);
		after = data.posts.pageInfo.hasNextPage ? data.posts.pageInfo.endCursor : null;
	} while (after);

	return posts;
}
