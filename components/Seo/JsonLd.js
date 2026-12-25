import Head from 'next/head';

// `<` is escaped so that content coming from WordPress can never close the script tag.
const JsonLd = ({ data }) => (
	<Head>
		<script
			key="json-ld"
			type="application/ld+json"
			dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
		/>
	</Head>
);

export default JsonLd;
