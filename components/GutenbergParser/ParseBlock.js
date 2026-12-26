import { Box, Flex, Heading, ListItem, OrderedList, Text, UnorderedList } from "@chakra-ui/react";
import he from 'he';
import _ from "lodash";
import { ATTRIBUTE_NAMES, BUTTON_STYLE, FLEX_LAYOUT, GROUP_STYLE, H_STYLE, P_STYLE } from "../../src/default-values";
import { parseClassNameString, parseStyles } from "../../src/helper-functions";
import { flexAlignment, flexOrientation } from '../../src/value-mappings';
import Button from "./Button/Button";
import Buttons from "./Button/Buttons";
import Code from "./Code/Code";
import Column from "./Column";
import Columns from "./Columns";
import EmbedBlock from "./EmbedBlock/EmbedBlock";
import ImageBlock from "./ImageBlock/ImageBlock";
import MediaText from "./MediaText";
import Paragraph from "./Paragraph/Paragraph";
import QueryLoop from "./QueryLoop/QueryLoop";
import ScatteredImageCards from "./ScatteredImageCards/ScatteredImageCards";
import Slider from "./Slider/Slider";

const ParseBlock = ({blocks, depth, searchComponent, extra}) => {

	if( blocks.length < 0 ) {
		return;
	}

	let elements = [];

	blocks.forEach((block, index) => {

		let key = `${block.name}-${depth}-${index}`;

		/**
		 * Following attributes can be passed through custom classes section( e.g - "pt=20px;mr=50%" ):
		 * - pt: "0px",
		 * - pb: "0px",
		 * - pr: "0px",
		 * - pl: "0px",
		 * - mt: "0px",
		 * - mb: "0px",
		 * - mr: "0px",
		 * - ml: "0px",
		 * - width: "100%",
		 * - height: "100%"
		 * - box-shadow: ""
		 * - border-radius: ""
		 */
		let customAttributesRaw = parseClassNameString(block.attributes.className);
		let customAttributes = {};
		_.merge(customAttributes, ATTRIBUTE_NAMES, customAttributesRaw);

		if(block?.attributes?.style?.spacing?.padding){
			if(customAttributesRaw.pr===undefined && block.attributes.style.spacing.padding.right){
				customAttributes.pr = block.attributes.style.spacing.padding.right;
			}
			if(customAttributesRaw.pl===undefined && block.attributes.style.spacing.padding.left){
				customAttributes.pl = block.attributes.style.spacing.padding.left;
			}
			if(customAttributesRaw.pt===undefined && block.attributes.style.spacing.padding.top){
				customAttributes.pt = block.attributes.style.spacing.padding.top;
			}
			if(customAttributesRaw.pb===undefined && block.attributes.style.spacing.padding.bottom){
				customAttributes.pb = block.attributes.style.spacing.padding.bottom;
			}
		}

		switch(block.name) {
			case "core/spacer":
				elements.push(
					<Box
					key={key}
					pt={block.attributes.height}
					></Box>
				);
				break;
			case "core/media-text":
				let wrap = (block.attributes.isStackedOnMobile) ? block.attributes.isStackedOnMobile : false;
				let flexDirection = (block.attributes.mediaPosition && block.attributes.mediaPosition === "left") ? "row-reverse" : "row";
				let verticalPositioning = (block.attributes.mediaPosition) ? flexAlignment[block.attributes.verticalAlignment] : "center";
				elements.push(
					<MediaText wrap={wrap} key={key} alignItems={verticalPositioning} flexDirection={flexDirection} mediaWidth={block.attributes.mediaWidth ?? 50} mediaLink={block.attributes.mediaUrl ?? "#"} mb={customAttributes.mb} mt={customAttributes.mt} mr={customAttributes.mr} ml={customAttributes.ml} pl={customAttributes.pl} pr={customAttributes.pr} pt={customAttributes.pt} pb={customAttributes.pb} variant={customAttributes.variant}>
						<ParseBlock blocks={block.innerBlocks} depth={depth+1} searchComponent={searchComponent} />
					</MediaText>
				);
				break;
			case "core/group":
				var style = {};
				_.merge(style, GROUP_STYLE, (block.attributes.style) ?? {});
				if(block.attributes.backgroundColor !== undefined) style.color.gradient = block.attributes.backgroundColor;
				style.width = "100%";
				if(customAttributesRaw.width !== undefined) style.width = customAttributesRaw.width;
				elements.push(
					<Flex flexDirection="row" justifyContent="center" alignItems="stretch" key={key} mb={customAttributes.mb} mt={customAttributes.mt} mr={customAttributes.mr} ml={customAttributes.ml} width="100%">
						<Box pl={customAttributes.pl} pr={customAttributes.pr} pt={customAttributes.pt} pb={customAttributes.pb} background={style.color.gradient} width={style.width} boxShadow={customAttributes['box-shadow']} borderRadius={customAttributes['border-radius']}>
							<ParseBlock blocks={block.innerBlocks} depth={depth+1} searchComponent={searchComponent} />
						</Box>
					</Flex>
				);
				break;
			case "core/columns":
				elements.push(
					<Columns key={key} mb={customAttributes.mb} mt={customAttributes.mt} mr={customAttributes.mr} ml={customAttributes.ml} pl={customAttributes.pl} pr={customAttributes.pr} pt={customAttributes.pt} pb={customAttributes.pb} verticalAlignment={flexAlignment[block.attributes.verticalAlignment] ?? "center"}>
						<ParseBlock blocks={block.innerBlocks} depth={depth+1} extra={{totalColumns: block.innerBlocks.length}} searchComponent={searchComponent} />
					</Columns>
				);
				break;
			case "core/column":
				elements.push(
					<Column key={key} mb={customAttributes.mb} mt={customAttributes.mt} mr={customAttributes.mr} ml={customAttributes.ml} pl={customAttributes.pl} pr={customAttributes.pr} pt={customAttributes.pt} pb={customAttributes.pb} borderLeft={customAttributes.bl} borderRight={customAttributes.br} borderTop={customAttributes.bt} borderBottom={customAttributes.bb} columnNumber={index} totalColumns={extra.totalColumns}>
						<ParseBlock blocks={block.innerBlocks} depth={depth+1} searchComponent={searchComponent} />
					</Column>
				);
				break;
			case "core/heading":
				var style = {};
				_.merge(style, H_STYLE[block.attributes.level], block.attributes.style);
				if(block?.attributes?.textColor !== undefined) style.color.text = block?.attributes?.textColor;
				elements.push(
					<Heading key={key} as={`h${block.attributes.level}`} fontSize={style.typography.fontSize} fontWeight={style.typography.fontWeight} letterSpacing="-0.02em" lineHeight={style.typography.lineHeight} color={style.color.text} textAlign={block.attributes.textAlign} mb={customAttributes.mb} mt={customAttributes.mt} mr={customAttributes.mr} ml={customAttributes.ml} pl={customAttributes.pl} pr={customAttributes.pr} pt={customAttributes.pt} pb={customAttributes.pb} width={customAttributes.width}>
						<span dangerouslySetInnerHTML={{ __html: he.decode(block.saveContent) }} />
						<ParseBlock blocks={block.innerBlocks} depth={depth+1} searchComponent={searchComponent} />
					</Heading>
				);
				break;
			case "core/paragraph":
				var style = parseStyles(block.attributes, P_STYLE);
				elements.push(
					<Paragraph key={key} fontSize={style.typography.fontSize} fontWeight={style.typography.fontWeight} lineHeight={style.typography.lineHeight} color={style.color.text} textAlign={block.attributes.align} mb={customAttributes.mb} mt={customAttributes.mt} mr={customAttributes.mr} ml={customAttributes.ml} pl={customAttributes.pl} pr={customAttributes.pr} pt={customAttributes.pt} pb={customAttributes.pb} width={customAttributes.width}>
						<span dangerouslySetInnerHTML={{ __html: he.decode(block.saveContent) }} />
						<ParseBlock blocks={block.innerBlocks} depth={depth+1} searchComponent={searchComponent} />
					</Paragraph>
				);
				break;
			case "core/search":
				if(searchComponent === undefined){
					elements.push( <Box key={key} mb={customAttributes.mb} mt={customAttributes.mt} mr={customAttributes.mr} ml={customAttributes.ml} pl={customAttributes.pl} pr={customAttributes.pr} pt={customAttributes.pt} pb={customAttributes.pb}><Text as="kbd">Could not render block {block.name} because searchComponent prop has not been passed to ParseBlock component!</Text></Box> );
				} else {
					elements.push(
						<Box key={key}>
							{searchComponent}
						</Box>
					);
				}
				break;
			case "core/query":
				elements.push(
					<Box key={key} mb={customAttributes.mb} mt={customAttributes.mt} mr={customAttributes.mr} ml={customAttributes.ml} pl={customAttributes.pl} pr={customAttributes.pr} pt={customAttributes.pt} pb={customAttributes.pb}>
						<QueryLoop attributes={block.attributes} />
					</Box>
				);
				break;
			case "core/list":
				var style = parseStyles(block.attributes, P_STYLE);
				var ListComponent = block.attributes.ordered ? OrderedList : UnorderedList;
				var isNestedList = depth > 2;
				var listStyleType = block.attributes.ordered ? "decimal" : (isNestedList ? "circle" : "disc");
				elements.push(
					<ListComponent key={key} fontSize={style.typography.fontSize} fontWeight={style.typography.fontWeight} lineHeight={style.typography.lineHeight} color={style.color.text} textAlign={block.attributes.align} listStyleType={listStyleType} spacing="10px" mb={isNestedList ? "0px" : customAttributes.mb} mt={isNestedList ? "10px" : customAttributes.mt} mr={customAttributes.mr} ml={customAttributes.ml} pl={isNestedList ? "1.5rem" : "1.25rem"} pr={customAttributes.pr} pt={customAttributes.pt} pb={customAttributes.pb} width={customAttributes.width}>
						<ParseBlock blocks={block.innerBlocks} depth={depth+1} searchComponent={searchComponent} />
					</ListComponent>
				);
				break;
			case "core/list-item":
				var style = parseStyles(block.attributes, P_STYLE);
				elements.push(
					<ListItem key={key} fontSize={style.typography.fontSize} fontWeight={style.typography.fontWeight} lineHeight={style.typography.lineHeight} color={style.color.text} textAlign={block.attributes.align} mb="0px" mt="0px" mr={customAttributes.mr} ml={customAttributes.ml} pl={customAttributes.pl} pr={customAttributes.pr} pt={customAttributes.pt} pb={customAttributes.pb} width={customAttributes.width}>
						<span dangerouslySetInnerHTML={{ __html: he.decode(block.attributes.content ?? block.saveContent) }} />
						<ParseBlock blocks={block.innerBlocks} depth={depth+1} searchComponent={searchComponent} />
					</ListItem>
				);
				break;
			case "core/image":
				var borderRadius = block?.attributes?.style?.border?.radius ?? "10px";
				customAttributes.height = block?.attributes?.height ?? "auto";
				customAttributes.width = block?.attributes?.width ?? "auto";
				elements.push(
					<Box key={key} mb={customAttributes.mb} mt={customAttributes.mt} mr={customAttributes.mr} ml={customAttributes.ml} pl={customAttributes.pl} pr={customAttributes.pr} pt={customAttributes.pt} pb={customAttributes.pb}>
						<ImageBlock src={block.attributes.url} alt={block.attributes.alt} height={customAttributes.height} width={customAttributes.width} borderRadius={borderRadius} />
					</Box>
				);
				break;
			case "core/gallery":
				elements.push(
					<Slider key={key} blocks={block.innerBlocks} depth={depth+1} />
				)
				break;
			case "core/buttons":
				let layout = {};
				_.merge(layout, FLEX_LAYOUT, block.attributes.layout);
				elements.push(
					<Buttons key={key} flexWrap={layout.flexWrap} flexDirection={flexOrientation[layout.flexDirection]} alignItems="center" justifyContent={layout.justifyContent}>
						<ParseBlock blocks={block.innerBlocks} depth={depth+1} searchComponent={searchComponent} />
				  	</Buttons>
				);
				break;
			case "core/button":
				var style = parseStyles(block.attributes, BUTTON_STYLE);
				elements.push(
					<Button
					key={key}
					height={customAttributes.height}
					width={customAttributes.width}
					borderRadius={style.border.radius}
					bg={style.color.background}
					color={style.color.text}
					lineHeight='1.2'
					fontSize={style}
					fontWeight='500'
					borderColor='var(--site-line)'
					_hover={{ bg: "var(--site-button-hover)" }}
					_active={{
						bg: "var(--site-button-hover)",
						transform: 'scale(0.98)',
					}}
					_focus={{
						boxShadow:
						'0 0 0 2px var(--site-accent)',
					}}
					mb={customAttributes.mb} mt={customAttributes.mt} mr={customAttributes.mr} ml={customAttributes.ml} pl={customAttributes.pl} pr={customAttributes.pr} pt={customAttributes.pt} pb={customAttributes.pb}
					link={block.attributes.url ?? "#"}
					>
						{he.decode(block.attributes.text)}
					</Button>
				);
				break;
			case "core/embed":
				if(block?.attributes?.providerNameSlug === 'youtube'){
					let youtubeRegex = new RegExp( "(?:youtu\.be\/)([a-zA-Z0-9_-]{11})", "gm" );
					let matches = youtubeRegex.exec( block?.attributes?.url );
					if( matches === null || matches.length < 2 ) {
						console.log( "YOUTUBE EMBED ERROR" );
						break;
					}
					elements.push(
						<EmbedBlock
							key={key}
							src={`https://www.youtube.com/embed/${matches[1]}?feature=embed`}
							title={block?.attributes?.caption || 'YouTube video'}
							aspectRatio="16 / 9"
						/>
					);
					break;
				}
				if(block?.attributes?.providerNameSlug === 'spotify'){
					let spotifyRegex = new RegExp( "open\\.spotify\\.com\\/playlist\\/(.*)\\?si=(.*)", "gm" );
					let matches = spotifyRegex.exec( block?.attributes?.url );
					if( matches === null || matches.length < 2 ) {
						console.log( "SPOTIFY EMBED ERROR" );
						break;
					}
					elements.push(
						<EmbedBlock
							key={key}
							src={`https://open.spotify.com/embed/playlist/${matches[1]}?utm_source=generator`}
							title={block?.attributes?.caption || 'Spotify playlist'}
							aspectRatio="5 / 7"
						/>
					);
					break;
				}
				elements.push( <Box key={key} mb={customAttributes.mb} mt={customAttributes.mt} mr={customAttributes.mr} ml={customAttributes.ml} pl={customAttributes.pl} pr={customAttributes.pr} pt={customAttributes.pt} pb={customAttributes.pb}><Text as="kbd">Could not identify type of {block.name} block type!</Text></Box> );
				break;
			case 'core/code':
				elements.push(
					<Code key={key} block={block} mb={customAttributes.mb} mt={customAttributes.mt} mr={customAttributes.mr} ml={customAttributes.ml} />
				)
				break;
			case 'core/html':
				elements.push(
					<span dangerouslySetInnerHTML={{ __html: block.attributes.content }} />
				)
				break;
			case 'souptik/scattered-image-cards':
				elements.push(
					<ScatteredImageCards key={key} images={block.attributes.images ?? []} />
				);
				break;
			default:
				elements.push( <Box key={key} mb={customAttributes.mb} mt={customAttributes.mt} mr={customAttributes.mr} ml={customAttributes.ml} pl={customAttributes.pl} pr={customAttributes.pr} pt={customAttributes.pt} pb={customAttributes.pb}><Text as="kbd">Could not identify block of type {block.name}!</Text></Box> );
				break;
		}

	});

	return (
		<>
			{elements}
		</>
	);

}

export default ParseBlock;
