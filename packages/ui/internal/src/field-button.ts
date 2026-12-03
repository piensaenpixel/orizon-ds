/**
 * The size of an IconButton inside a field (Password's toggle, CopyInline's copy button): one step below the field,
 * so it fits inside it with room around. Keyed by the field size (24, 28, 32 or 36px).
 */
export const OPOR_FIELD_BUTTON_SIZE = { xs: 'xs', sm: 'xs', md: 'sm', lg: 'md' } as const satisfies Record<'xs' | 'sm' | 'md' | 'lg', 'xs' | 'sm' | 'md'>;
