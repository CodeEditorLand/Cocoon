/**
 * # Cocoon/Source/Protocol/Reverse/Tree/Function/TreeItemOf.ts: TreeItemOf.
 *
 * @module Protocol/Reverse/Tree/Function/TreeItemOf
 */

/** Converts one ext-host `TreeItem` DTO into Mountain's tree-item wire shape. */

export default (Item: any): any => {

	if (!Item || typeof Item !== "object" || Array.isArray(Item)) {
		return undefined;
	}

	const RawLabel = Item.label;

	let Label = "";

	if (typeof RawLabel === "string") {
		Label = RawLabel;
	} else if (RawLabel && typeof RawLabel === "object") {
		Label =
			typeof RawLabel.label === "string"
				? RawLabel.label
				: typeof RawLabel.label?.value === "string"
					? RawLabel.label.value
					: typeof RawLabel.value === "string"
						? RawLabel.value
						: "";
	}

	const IconStringOf = (Raw: any): string => {
		if (typeof Raw === "string") return Raw;

		if (Raw && typeof Raw === "object") {
			if (typeof Raw.id === "string") return Raw.id;

			if (typeof Raw.external === "string") return Raw.external;

			if (typeof Raw.path === "string") return Raw.path;
		}

		return "";
	};

	// A vanilla TreeItem icon may be a string, a ThemeIcon (`{ id }`), a URI
	// component object, or a `{ light, dark }` pair. Preserve both halves of
	// the pair instead of flattening it to one variant: `icon` carries the
	// light half and `iconDark` the dark half for Sky's ToTreeItem.
	const IconPair =
		Item.icon &&
		typeof Item.icon === "object" &&
		!Array.isArray(Item.icon) &&
		("light" in Item.icon || "dark" in Item.icon)

			? Item.icon
			: undefined;

	let Icon = IconStringOf(IconPair ? IconPair.light : Item.icon);

	if (Icon.length === 0) {
		Icon = IconStringOf(Item.themeIcon);
	}

	const IconDark = IconStringOf(Item.iconDark ?? IconPair?.dark);

	const CollapsibleState =
		typeof Item.collapsibleState === "number"
			? Item.collapsibleState
			: Item.isCollapsed === true
				? 1
				: 0;

	return {
		...Item,

		collapsibleState: CollapsibleState,

		handle:
			typeof Item.handle === "string"
				? Item.handle
				: String(Item.handle ?? ""),

		icon: Icon,

		iconDark: IconDark.length > 0 ? IconDark : undefined,

		isCollapsed: CollapsibleState === 1,

		label: Label,
	};
};
