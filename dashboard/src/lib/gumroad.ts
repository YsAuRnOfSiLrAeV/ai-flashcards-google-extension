export function parseGumroadProductIdentifier(input: string | undefined | null) {
  if (!input) {
    return { productId: null, permalink: null };
  }

  const value = input.trim();

  if (value.startsWith('prod_') || value.endsWith('=')) {
    return { productId: value, permalink: null };
  }

  if (value.startsWith('http')) {
    const match = value.match(/\/l\/([^/?#]+)/);
    if (match?.[1]) {
      return { productId: null, permalink: match[1] };
    }
    const parts = value.split('/');
    return { productId: null, permalink: parts.at(-1) ?? value };
  }

  // treat plain text as permalink slug
  return { productId: null, permalink: value.replace(/^\//, '') };
}

