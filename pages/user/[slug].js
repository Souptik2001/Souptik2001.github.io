import { gql } from '@apollo/client';
import { Box, Button, Flex, Heading, Image } from '@chakra-ui/react';
import { isEmpty } from 'lodash';
import Head from "next/head";
import { useState } from 'react';
import JsonLd from '../../components/Seo/JsonLd';
import Layout from "../../components/Layout";
import Blogcard from '../../components/User/Blogcard';
import client from "../../src/apollo/Client";
import StripTags from '../../src/escaping/StripTags';
import { AUTHOR_NAME, AUTHOR_SLUG, getProfileSchema } from '../../src/seo';
import { REVALIDATE_SECONDS, notFoundResult } from '../../src/isr';
import styles from '../../styles/Blog.module.css';
import userStyles from '../../styles/User.module.css';

export default function User({user, displayWPNotice, slug}) {

	const loadMore = async () => {

		setIsLoading(true);

		const morePostsJSON = await fetch(`/api/fetch-blogs?nextCursor=${nextCursor}&&authorName=${slug}`);
		const morePostsResponse = await morePostsJSON.json();

		// Handle error here.

		const morePosts = morePostsResponse.blogs;

		setBlogs((prevBlogs) => {
			return prevBlogs.concat(morePosts.data.posts.edges);
		});

		setNextCursor(morePosts.data.posts.pageInfo.endCursor);
		setHasMore(morePosts.data.posts.pageInfo.hasNextPage);
		setIsLoading(false);

	}

	const [isLoading, setIsLoading] = useState(false);
	const [hasMore, setHasMore] = useState(user?.posts?.pageInfo?.hasNextPage);
	const [nextCursor, setNextCursor] = useState(user?.posts?.pageInfo?.endCursor);
	const [blogs, setBlogs] = useState(user?.posts?.edges);

	let authorName = user?.name;

	if( user?.firstName !== undefined && user?.firstName !== null ) {

		authorName = user?.firstName;

		if( user?.lastName !== undefined && user?.lastName !== null ) {

			authorName += " " + user?.lastName;

		}

	}

	let registered = user?.registered;

	registered = registered.split( ' ' );

	registered = ( registered.length > 0 ) ? registered[0] : '';

	// We need to modify the object, therefore create a new one, otherwise the original object is not editable.
	user = {...user};

	if ( user.url && user.uri ) {
		user.link = user?.url + user?.uri;
	}

	const isSiteAuthor = slug === AUTHOR_SLUG;
	const pageTitle = isSiteAuthor ? `Posts by ${AUTHOR_NAME}` : `${authorName} | Souptik's Blog`;
	const pageDescription = `Posts by ${authorName} on Souptik's Blog.`;

	return(
		<Layout
		data={user}
		customPageTitle={pageTitle}
		customPageDescription={pageDescription}
		customSeoMeta={{
			title: pageTitle,
			description: pageDescription,
			siteName: "Souptik's Blog"
		}}
		displayWPNotice={displayWPNotice}
		noindex={! blogs?.length}
		>
			<Head>
		  		<title>{pageTitle}</title>
			</Head>
			{isSiteAuthor && <JsonLd data={getProfileSchema()} />}
			<Box px="10%" className="container">
				<Heading as="h1" fontWeight="600" className={styles.b_head}>
					{StripTags(authorName)}
				</Heading>
				<Box className={styles.b_info}>
					Member since <strong>{registered}</strong>
				</Box>
				<Flex flexDirection="row" justifyContent="center" alignItems="center">
					<Box textAlign="center" className={styles.b_info} width="fit-content" borderRadius="20px" px="10px" py="5px" fontWeight="600" bg="var(--site-tint)">{user?.role?.name}</Box>
				</Flex>
				<Box marginTop="30px" display="flex" flexDirection="row" justifyContent="center" alignItems="center">
					<Image __css={{aspectRatio: '1/1'}} height="96px" boxShadow="0 0 36px rgb(var(--site-apricot) / 35%)" borderRadius="50" src={user?.avatar?.url} alt="User profile picture" />
				</Box>
				<Flex marginTop="40px" flexDirection="row" justifyContent="center" alignItems="center">
					<Box letterSpacing="2.5px" lineHeight="30px" __css={{wordSpacing: "10px"}} textAlign="center" width={["100%", null, null, "50%"]} color="var(--site-heading)">
						{StripTags( user?.description )}
					</Box>
				</Flex>

				<Box marginTop="100px" marginBottom="50px">
					<Heading fontWeight="400" marginBottom="50px" className={styles.b_head}>
						Blogs
					</Heading>
					{
						blogs?.map((item, index) => {
							// The index will not change dynamically. So, safe to use index.
							return (
							<Blogcard key={`key-${index}`} data={item.node} styles={userStyles} />
							);

						})
					}
					<Flex width="100%" flexDirection="row" justifyContent="center" alignContent="center">
						<Button
							marginTop="50px"
							lineHeight='24px'
							transition='all 0.2s cubic-bezier(.08,.52,.52,1)'
							borderRadius='5px'
							fontSize='16px'
							padding="15px"
							fontWeight='600'
							bg= "var(--site-button)"
							border='1.5px solid var(--site-button)'
							color='var(--site-heading)'
							_hover={{
							bg: "var(--site-button-hover)",
							}}
							_active={{
							bg: "var(--site-button-hover)",
							transform: 'scale(0.98)',
							}}
							_focus={{
							boxShadow:
							'0 0 0 2px var(--site-accent)',
							}}
							isDisabled={!hasMore}
							isLoading={isLoading}
							loadingText='Loading'
							onClick={loadMore}
						>
							Load More
						</Button>
					</Flex>
              </Box>
			</Box>
		</Layout>
	);

}

export async function getStaticProps({params}){

	const {slug} = params;

	try{
		let user = await client.query({
			query: gql`
				query fetchUserData {
					user(id: "${slug}", idType: SLUG) {
						id
						description
						firstName
						lastName
						name
						nicename
						nickname
						url
						uri
						avatar {
							url
						}
						role {
							name
							slug
						}
						registered
						posts(first: 2) {
							edges {
								node {
									id
									date
									excerpt
									slug
									title
							  	}
							}
							pageInfo {
								endCursor
								hasNextPage
							}
						}
					}
				}
			`
		});

		if(user?.data?.user === undefined || user?.data?.user === null) {

			return notFoundResult;

		}

		return {
			props: {
				slug,
				user: user?.data?.user,
				displayWPNotice: process.env.DISPLAY_WP_SITE_NOTICE ?? null,
			},
			revalidate: REVALIDATE_SECONDS,
		}
	} catch(error) {
		// Rethrown so that Next.js keeps serving the last good page, instead of replacing it with a 404.
		throw error;
	}

}

export async function getStaticPaths(){

	let users = await client.query({
		query: gql`
		  query fetchUsers {
			users(first: 10) {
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

    const pathsData = [];

	while( users?.data?.users?.edges !== undefined ) {

		users?.data?.users?.edges?.map((user) => {
			if (!isEmpty(user?.node?.slug)) {
				pathsData.push({ params: { slug: user?.node?.slug } });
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

    return {
        paths: pathsData,
        fallback: 'blocking'
    };

}
