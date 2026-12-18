import { Icon, Input, InputGroup, InputLeftElement } from "@chakra-ui/react";
import { FaSearch } from "react-icons/fa";
import { debounce } from "lodash";

export default function Search({ setSearchTerm, updateBlogs, setNextCursor, setIsSearching }) {

	const search = (searchTerm) => {
		setIsSearching(true);

		// Set search term.
		setSearchTerm(searchTerm);

		// Reset next cursor.
		setNextCursor('');

		// Execute the search.
		updateBlogs(searchTerm, '', true);
	}

	return (
		<InputGroup>
			<InputLeftElement
				height="100%"
				pointerEvents='none'
			>
				<Icon
					as={FaSearch}
					color="var(--site-accent)"
				/>
			</InputLeftElement>
			<Input
				placeholder="Search..."
				_placeholder={{
					opacity: 1,
					color: 'var(--site-muted)'
				}}
				size="lg"
				type="text"
				color="var(--site-heading)"
				background="var(--site-surface)"
				backdropBlur="4px"
				_hover={{
					bg: "var(--site-tint)"
				}}
				borderColor="var(--site-line)"
				_focusVisible={{
					borderColor: "var(--site-accent)",
					boxShadow: "0 0 0 1px var(--site-accent)"
				}}
				onChange={(event) => {
					debounce( () => { search(event.target.value) }, 300 )();
				}}
			/>
	  	</InputGroup>
	);

}
