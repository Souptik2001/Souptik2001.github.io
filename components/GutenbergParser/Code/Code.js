import { Box, Icon, useToast } from "@chakra-ui/react";
import he from 'he';
import { useState } from "react";
import { BiCopy } from 'react-icons/bi';
import { BsCheckAll } from 'react-icons/bs';

// Returns the plain code from the saved markup, `<pre class="wp-block-code"><code>…</code></pre>`.
const getCodeContent = (markup = '') => {
	const code = markup.match(/<code[^>]*>([\s\S]*)<\/code>/)?.[1] ?? '';

	return he.decode(code.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, ''));
};

const Code = ({block, ...props}) => {

	const toast = useToast();

	const [displayCopyIcon, setDisplayCopyIcon] = useState(false);
	const [copied, setCopied] = useState(false);

	const codeContent = getCodeContent(block.saveContent);

	if (!codeContent) return null;

	return (
		<Box
		width="100%"
		border="1px solid var(--site-line)"
		color="var(--site-text)"
		pt={ block?.attributes?.style?.spacing?.padding?.top ?? "16px" }
		pb={ block?.attributes?.style?.spacing?.padding?.bottom ?? "16px" }
		pr={ block?.attributes?.style?.spacing?.padding?.right ?? "16px" }
		pl={ block?.attributes?.style?.spacing?.padding?.left ?? "16px" }
		borderRadius="5px"
		cursor="copy"
		onClick={() => {
			navigator.clipboard.writeText(codeContent);
			setCopied(true);
			toast({
				title: 'Copied to clipboard.',
				status: 'success',
				duration: 1000,
				isClosable: false,
				variant: 'left-accent',
				position: 'bottom-left',
			})
		}}
		backdropFilter="blur(10px)"
		transition="background-color 0.2s"
		_hover={{
			backgroundColor: "var(--site-tint)"
		}}
		onMouseOver={() => setDisplayCopyIcon(true)}
		onMouseLeave={() => {
			setDisplayCopyIcon(false);
			setCopied(false);
		}}
		position="relative"
		{...props}
		>
			<code style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }} className="no-code-style">{codeContent}</code>
			<Box
			display="flex"
			justifyContent="center"
			alignItems="center"
			marginRight="20px"
			borderRadius="5px"
			background="var(--site-hover)"
			position="absolute"
			right="0"
			top="50%"
			transform="translateY(-50%)"
			height="40px"
			width="40px"
			transition="all 0.2s"
			opacity={displayCopyIcon ? "100%" : "0%"}
			>
				{
					! copied
					&&
					<Icon
					as={BiCopy}
					color="black"
					/>
				}
				{
					copied
					&&
					<Icon
					as={BsCheckAll}
					color="black"
					/>
				}
			</Box>
		</Box>
	)

}

export default Code;