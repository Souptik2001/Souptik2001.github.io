// Safety net for changes WordPress does not announce, e.g. edits to an already published post.
export const REVALIDATE_SECONDS = 3600;

// Without `revalidate`, a 404 is cached until the next deploy, even once the content gets published.
export const notFoundResult = {
	notFound: true,
	revalidate: 60,
};
