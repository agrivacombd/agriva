const BENGALI_MAP: Record<string, string> = {
  "অ":"o","আ":"a","ই":"i","ঈ":"i","উ":"u","ঊ":"u","ঋ":"ri","এ":"e","ঐ":"oi","ও":"o","ঔ":"ou",
  "ক":"k","খ":"kh","গ":"g","ঘ":"gh","ঙ":"ng","চ":"ch","ছ":"chh","জ":"j","ঝ":"jh","ঞ":"n",
  "ট":"t","ঠ":"th","ড":"d","ঢ":"dh","ণ":"n","ত":"t","থ":"th","দ":"d","ধ":"dh","ন":"n",
  "প":"p","ফ":"ph","ব":"b","ভ":"bh","ম":"m","য":"j","র":"r","ল":"l","শ":"sh","ষ":"sh","স":"s","হ":"h",
  "ড়":"r","ঢ়":"rh","য়":"y","ৎ":"t","ং":"ng","ঃ":"h","ঁ":"n",
  "া":"a","ি":"i","ী":"i","ু":"u","ূ":"u","ৃ":"ri","ে":"e","ৈ":"oi","ো":"o","ৌ":"ou",
  "০":"0","১":"1","২":"2","৩":"3","৪":"4","৫":"5","৬":"6","৭":"7","৮":"8","৯":"9",
};
const VIRAMA = "্";

/** Deterministic ASCII transliteration for Bengali product names and SEO URLs. */
export function transliterateProductName(value: string): string {
  const chars = Array.from(value.normalize("NFC"));
  let output = "";
  for (let i = 0; i < chars.length; i += 1) {
    const char = chars[i];
    if (char === VIRAMA) { output = output.replace(/a$/, ""); continue; }
    const mapped = BENGALI_MAP[char];
    if (mapped) {
      if (/^[ক-হড়ঢ়য়]$/.test(char)) {
        const next = chars[i + 1];
        if (next && BENGALI_MAP[next] && /^[ািীুূৃেৈোৌ]$/.test(next)) {
          output += mapped;
        } else if (next === VIRAMA) {
          output += mapped;
        } else {
          output += mapped + "a";
        }
      } else {
        output += mapped;
      }
    } else if (/[A-Za-z0-9]/.test(char)) {
      output += char.toLowerCase();
    } else {
      output += "-";
    }
  }
  if (chars.length && /^[ক-হড়ঢ়য়]$/.test(chars[chars.length - 1])) output = output.replace(/a$/, "");
  return output.replace(/-+/g, "-").replace(/^-|-$/g, "").replace(/[^a-z0-9-]/g, "");
}

export function productNameToSlug(value: string): string {
  const transliterated = transliterateProductName(value);
  return transliterated.replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, 90).replace(/-$/g, "");
}

export function isValidProductSlug(value: string): boolean {
  return value.length >= 3 && value.length <= 100 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}
