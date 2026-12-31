import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const page = read("../app/marketplace/[productId]/page.tsx");
const purchase = read("../components/marketplace/CheckoutButton.tsx");
const productDetails = read("../components/marketplace/MarketplaceProductDetails.tsx");
const relatedUpsell = read("../components/marketplace/RelatedProductUpsell.tsx");
const route = read("../app/api/checkout/route.ts");
const cartRoute = read("../app/api/checkout/cart/route.ts");
const catalogue = read("../components/marketplace/MarketplaceCore.tsx");
const storefront = read("../app/marketplace/page.tsx");
const cart = read("../app/cart/page.tsx");
const checkout = read("../app/checkout/page.tsx");
const migration = read("../supabase/migrations/20261102161719_atomic_marketplace_cart_checkout.sql");
const guestGuardMigration = read("../supabase/migrations/20261119180000_guard_direct_cod_guest_buyer_identity.sql");
const divisionHelper = read("../lib/bangladesh-division.ts");

for (const required of ["productSlug={product.slug}", "unitPrice={Number(product.price)}", "stock={Number(product.stock ?? 0)}", "shippingClass={product.shipping_class ?? null}"]) {
  assert.ok(page.includes(required), "Product page must pass its actual " + required);
}
assert.ok(page.includes("const checkoutDisabled = (!packagePriced && !hasRealPrice) || !hasStock || Number(product.stock) < 1") && page.includes("disabled={checkoutDisabled}"), "Unavailable products must remain disabled while in-stock package-priced products stay purchasable");
assert.ok(page.includes("categorySlug={product.category_slug}"), "Shared product details must receive the canonical product category slug");
for (const section of ['title="পণ্যের পরিচিতি"', 'title="ক্যাটাগরি অনুযায়ী স্পেসিফিকেশন"', 'title="ব্যবহার ও নির্দেশনা"', 'title="পণ্যের বৈশিষ্ট্য"', 'title="ওজন ও ডেলিভারি তথ্য"']) {
  assert.ok(productDetails.includes(section), "Every product page must retain the shared details section: " + section);
}
for (const category of ['seeds:', 'fertilizer:', '"crop-protection":', '"tools-equipment":', 'produce:', '"animal-feed":', '"premium-food-grains":']) {
  assert.ok(productDetails.includes(category), "Category-specific specification labels must cover " + category);
}
assert.ok(purchase.includes("(!isPackageProduct && (!Number.isFinite(unitPrice) || unitPrice < 0))"), "Package-priced checkout must not require a base unit price");
for (const selector of ["min-[375px]:py-5", "sm:py-10", "lg:py-14", "text-[clamp(1.35rem,5.5vw,1.75rem)]", "sm:hidden", "hidden sm:inline", 'href="#catalogue"', "scroll-mt-24"]) {
  assert.ok(storefront.includes(selector), "Marketplace banner responsive/mobile fast-navigation contract: " + selector);
}
assert.ok(storefront.includes('id="catalogue"'), "Mobile product shortcut must target the real storefront catalogue section");
assert.ok(catalogue.includes('id="marketplace-product-list"'), "The product list must retain its internal landmark");

for (const fragment of [
  "const CHOICES = [1, 2, 5, 10]",
  "Math.min(100, Math.max(0, Math.floor(Number(stock) || 0)))",
  "setQuantity(Math.min(maxQuantity, Math.max(1, value)))",
  "unitPrice * quantity",
  "aria-pressed={quantity === value && !customQuantitySelected && !customOrderSelected && !customQuantityOpen}",
  "const [customQuantityOpen, setCustomQuantityOpen] = useState(false)",
  "const [customQuantityInput, setCustomQuantityInput] = useState(\"1\")",
  "normalizeQuantityDigits(customQuantityInput)",
  'type="text" inputMode="numeric"',
  "inputMode=\"numeric\"",
  "quantity >= maxQuantity",
  "p_quantity: requestedQuantity",
  "quantity,",
  "paymentMethod: \"cod\"",
  "কার্টে যোগ করুন",
  "ক্যাশ অন ডেলিভারিতে অর্ডার নিশ্চিত করুন",
  "সরাসরি ক্যাশ অন ডেলিভারি অর্ডার",
]) {
  assert.ok(purchase.includes(fragment), "Missing purchase-options contract: " + fragment);
}
for (const src of [cart, checkout]) {
  assert.ok(src.includes('import { createSupabaseBrowserClient } from "@/lib/supabase/browser"'), "Cart and checkout must use the cookie-based auth client");
  assert.ok(!src.includes('from "@/lib/supabase/client"'), "Legacy localStorage auth must not be used in checkout");
}
assert.ok(purchase.includes("const customPreviewQuantity = /^[0-9]{1,3}$/.test(customPreviewInput) ? Number(customPreviewInput) : 0;") && purchase.includes("customPreviewQuantity <= maxQuantity"), "Custom package quantity accepts only integral in-stock values");
assert.ok(purchase.includes(".replace(/[০-৯]/g, digit =>"), "Bangla numeral keyboard input must be normalized");
assert.ok(purchase.includes("async function addToCart(requestedQuantity = quantity)") && purchase.includes("p_quantity: requestedQuantity"), "Cart addition must use the currently validated quantity");
assert.ok(purchase.includes("resolveMarketplaceCartUser"), "Detail purchase must use the shared guest-safe cart auth helper");
for (const fragment of ["fullAddress: form.fullAddress.trim()", 'setField("fullAddress"', "maxLength={250}"]) {
  assert.ok(checkout.includes(fragment), "Checkout must expose a single validated address input: " + fragment);
}
for (const removed of ['setField("unionOrArea"', 'setField("villageRoadHouse"', 'setField("landmark"', 'setField("postalCode"']) {
  assert.ok(!checkout.includes(removed), "Legacy form field is still visible: " + removed);
}
for (const fragment of [
  'lg:grid-cols-[minmax(0,1fr)_minmax(350px,0.82fr)]',
  'id="agriva-checkout-form"',
  'form="agriva-checkout-form"',
  'sm:grid-cols-2',
  'item.image_url',
  'item.unit',
  'getAdjacentPackageQuantity(item.slug, item.quantity, 1, item.stock) : item.quantity + 1',
  'getAdjacentPackageQuantity(item.slug, item.quantity, -1, item.stock) : item.quantity - 1',
  'void remove(item)',
  'subtotal',
  'invalidCart',
  'idempotencyKeyRef.current = ""',
  'checkoutDisabled',
  'ডিসকাউন্ট',
  'ডেলিভারি চার্জ',
  'কার্টে ফিরে যান',
]) {
  assert.ok(checkout.includes(fragment), "Responsive checkout must preserve cart controls and safe values: " + fragment);
}
assert.ok(checkout.includes("order-2 min-w-0 space-y-5") && checkout.includes("order-1 min-w-0"),
  "Mobile should show item summary before the delivery address form");
assert.ok(checkout.includes('select("id,product_id,quantity,unit_price")'),
  "Checkout must operate on actual cart item IDs");
assert.ok(checkout.includes('select("id,name,slug,image_url,unit,shipping_class,shipping_weight_grams,price,stock,status")'),
  "Checkout must use current catalogue price, stock and images");
assert.ok(!checkout.includes('৳১০০') && !checkout.includes('৳100') && !checkout.includes('৳৬৫০'),
  "Checkout must not invent shipping fees or discounts");

const packagePricing = read("../lib/marketplace/package-pricing.ts");
const packageMigration = read("../supabase/migrations/20261210143000_marketplace_package_pricing.sql");
const updatedPackageMigration = read("../supabase/migrations/20261231130000_update_marketplace_package_prices.sql");
for (const [slug, price] of [
  ["black-rice-seeds", "1: 350, 2: 650, 5: 1550, 10: 2800"],
  ["pakistani-basmati-seed", "1: 350, 2: 650, 5: 1550, 10: 2800"],
]) {
  assert.ok(packagePricing.includes('"'+slug+'"') && packagePricing.includes(price), "Package price map must contain all agreed prices for "+slug);
}
assert.ok(packagePricing.includes("MARKETPLACE_PACKAGE_CHOICES = [1, 2, 5, 10]"), "Fixed package choices should remain selectable");
assert.ok(packagePricing.includes("if (quantity <= 4) return quantity * 325") && packagePricing.includes("if (quantity <= 9) return quantity * 310") && packagePricing.includes("return quantity * 280"), "Custom package quantities must use the approved tier pricing");
for (const fragment of ["WHEN 1 THEN RETURN 350", "WHEN 2 THEN RETURN 650", "WHEN 5 THEN RETURN 1550", "WHEN 10 THEN RETURN 2800", "agriva-black-rice-kalo-chala-1-keji", "black-rice-seeds", "pakistani-basmati-seed"]) {
  assert.ok(updatedPackageMigration.includes(fragment), "Database package pricing migration must enforce: " + fragment);
}
assert.ok(purchase.includes("isPackageProduct ? packageTotal : unitPrice * quantity"), "Only the selected seed products use package-total pricing; other products retain unit-price multiplication");
assert.ok(purchase.includes('"grid grid-cols-2 gap-2 sm:gap-3"'), "Package options must use a responsive two-column selector");
assert.ok(purchase.includes('getMarketplacePackagePrice(productSlug, value) ?? 0'), "Each package option must show its actual server-matched package total");
assert.ok(purchase.includes('flex min-h-[76px] w-full flex-col items-center justify-center'), "Package options must have large, easy-to-tap mobile cards");
assert.ok(purchase.includes("!isPackageProduct && customQuantityOpen"), "Non-package custom quantities must retain their existing selector");
assert.ok(purchase.includes("isPackageProduct && customOrderOpen ? customPreviewQuantity") && purchase.includes("void addToCart(") && !purchase.includes("ফোনে কাস্টম অর্ডার"), "Custom package quantities must add directly to cart without a phone call");
assert.ok(catalogue.includes("isPackagePricedProduct(product.slug)") && catalogue.includes("প্যাকেজভিত্তিক"), "Marketplace listings must show package pricing instead of a misleading per-kg price");
assert.ok(relatedUpsell.includes("isPackagePricedProduct(product.slug)") && relatedUpsell.includes("getMarketplacePackagePrice(product.slug, requestedQuantity)"), "Related product upsells must also preserve conditional package pricing");
assert.ok(packageMigration.includes("marketplace_package_total_price(p.slug, p_quantity, p.price)"), "Direct COD checkout must calculate package totals on the server");
assert.ok(packageMigration.includes("marketplace_package_total_price(product_row.slug, cart_item.quantity, product_row.price)"), "Cart checkout must calculate package totals on the server");
assert.ok(packageMigration.includes("next_unit_price := round(public.marketplace_package_total_price"), "Cart additions must persist the effective package price");
assert.ok(updatedPackageMigration.includes("Unsupported package quantity for this product"), "The original package migration must retain its historical validation contract");
assert.ok(packageMigration.includes("round(total / p_quantity, 2)"), "Order line unit price must reconcile with the package total");
assert.ok(packageMigration.includes("c.status = 'active'"), "Package price backfill must not update cart items in converted or closed carts");


assert.ok(!checkout.includes('label="বিভাগ *"') && !checkout.includes('form.division'), "Checkout must not ask for division");
assert.ok(!checkout.includes("form.deliveryInstructions") && !checkout.includes("ডেলিভারির অতিরিক্ত নির্দেশনা"), "Checkout must not ask for optional delivery instructions");
assert.ok(cartRoute.includes('getBangladeshDivisionForDistrict(district)'), "Server must derive division from district");
assert.ok(divisionHelper.includes("[5, 10, 13, 16]") && divisionHelper.includes('return "ময়মনসিংহ"'), "Mymensingh district group must be handled separately");
assert.ok(divisionHelper.includes('return "ঢাকা"') && divisionHelper.includes('return "চট্টগ্রাম"'), "Bangladesh division derivation must cover the country");

const header = read("../components/site/SiteChrome.tsx");
const headerCart = read("../components/site/HeaderCartLink.tsx");
const authModal = read("../components/marketplace/MarketplaceAuthModal.tsx");
const phoneOtp = read("../components/auth/PhoneOtpAuth.tsx");
const loginPage = read("../app/login/page.tsx");
const signupPage = read("../app/signup/page.tsx");
const signupExperience = read("../components/auth/SignupExperience.tsx");
for (const part of ["<HeaderCartLink english={english} />", 'href="/cart"']) {
  assert.ok(part === 'href="/cart"' ? headerCart.includes(part) : header.includes(part), "Header must expose the cart");
}
assert.ok(headerCart.includes("CART_UPDATED_EVENT") && headerCart.includes("cart_items"), "Header cart count should use real cart rows and update on changes");
assert.ok(catalogue.includes("setAuthReturnTo(") && catalogue.includes("MarketplaceAuthModal"), "Guest card click should open login-first modal");
assert.ok(purchase.includes("setAuthPopupOpen(true)") && purchase.includes("MarketplaceAuthModal"), "Guest product click should open modal");
const cartAuth = read("../lib/marketplace/cart-auth.ts");
assert.ok(cartAuth.includes("auth.getSession()") && cartAuth.includes("auth.getUser()"), "Check existing cookie session before verifying the logged-in user");
assert.ok(cartAuth.indexOf("auth.getSession()") < cartAuth.indexOf("auth.getUser()"), "Guest session check must happen before the remote auth request");
assert.ok(cartAuth.includes("isMissingSessionError(sessionError)") && cartAuth.includes("isMissingSessionError(userError)"), "Missing session must be classified as a guest");
assert.ok(cartAuth.includes("auth.signInAnonymously()") && cartAuth.includes("return { supabase, user: data.user }"), "Guests must receive a cookie-backed anonymous buyer identity instead of a login-first null user");
assert.ok(catalogue.includes("if (!user) {") && catalogue.includes("setAuthReturnTo("), "No login must open popup from catalog");
assert.ok(purchase.includes("if (!user) {") && purchase.includes("setAuthPopupOpen(true)"), "No login must open popup from product details");
assert.ok(!catalogue.includes("কার্টে যোগ করা যায়নি। আপনার লগইন ও ইন্টারনেট সংযোগ যাচাই করুন।"), "No login should not appear as cart network failure");
assert.ok(purchase.includes('searchParams.get("addToCart")') && purchase.includes('searchParams.delete("addToCart")'), "Return-to-product cart intent must be one-time");
assert.ok(authModal.includes('useState<"login" | "signup">("login")'), "Login must be the default popup");
assert.ok(authModal.includes('PhoneOtpAuth') && authModal.includes("SignupExperience"), "Popup must offer email, phone, signup");
const oauthButtons = read("../components/auth/SocialAuthButtons.tsx");
const oauthCallback = read("../app/auth/callback/route.ts");
const socialProfile = read("../lib/auth/social-profile.ts");
const authRedirect = read("../lib/auth/safe-next.ts");
assert.ok(authModal.includes("SocialAuthButtons") && loginPage.includes("SocialAuthButtons") && signupExperience.includes("SocialAuthButtons"),
  "Google/Facebook OAuth must be available in popup, login and signup");
assert.ok(oauthButtons.includes('continueWith("google")') && oauthButtons.includes('continueWith("facebook")'),
  "Both Google and Facebook sign-in actions must be offered");
assert.ok(oauthButtons.includes("signInWithOAuth") && oauthButtons.includes("skipBrowserRedirect: true"),
  "Provider authentication must use Supabase OAuth with controlled browser redirect");
assert.ok(oauthButtons.includes('new URL("/auth/callback", window.location.origin)') &&
  oauthButtons.includes("safeAuthNextPath(returnTo"),
  "OAuth callback must return to the intended product with a safe relative path");
assert.ok(authRedirect.includes('value.startsWith("//")') &&
  authRedirect.includes('value.includes("\\\\")'),
  "External or unsafe OAuth return locations must be rejected");
assert.ok(oauthCallback.includes("exchangeCodeForSession(code)") &&
  oauthCallback.includes("fillMissingSocialProfileName(supabase, data.user)"),
  "Provider identity must be exchanged and profile name enriched server-side");
assert.ok(socialProfile.includes('item.provider === "google" || item.provider === "facebook"') &&
  socialProfile.includes('textField(verifiedProviderData, "full_name")') &&
  socialProfile.includes('textField(verifiedProviderData, "name")'),
  "Name must be sourced from Google/Facebook identity metadata");
assert.ok(socialProfile.includes('.eq("id", user.id)') &&
  socialProfile.includes('.or("full_name.is.null,full_name.eq.")'),
  "Social name autofill must not overwrite an existing AGRIVA display name");
assert.ok(!socialProfile.includes("selected_roles") && !socialProfile.includes("updateUser("),
  "Social display name autofill must not change account permissions or identity claims");
assert.ok(authModal.includes("window.location.assign(returnTo)"), "Authentication should restore the selected product");
assert.ok(phoneOtp.includes("signInWithOtp") && phoneOtp.includes("verifyOtp"), "Phone must authenticate with verified SMS OTP");
assert.ok(phoneOtp.includes('shouldCreateUser: mode === "signup"'), "Phone sign-in must not create unknown accounts");
assert.ok(loginPage.includes('method === "phone"') && signupExperience.includes('method === "phone"'), "Full login and signup pages must also offer phone");
assert.ok(signupPage.includes("returnTo"), "Signup must preserve selected product return path");

assert.ok(cartRoute.includes("isSimpleAddress ? upazila : (legacyArea || upazila)"), "Server should derive legacy area from an actual selected location");
assert.ok(cartRoute.includes("isSimpleAddress ? [rawFullAddress] : [legacyArea, legacyStreet]"), "Server must preserve the user-entered full address");
assert.ok(cartRoute.includes("p_idempotency_key: idempotencyKey"), "Idempotency protection must remain present");
assert.ok(catalogue.includes("recordListingClick(); onAddToCart();") && catalogue.includes("Add to Cart"), "Marketplace cards must provide an actual Add to Cart button");
assert.ok(catalogue.includes('productHrefPrefix === "/marketplace" ? (') && catalogue.includes('href={detailHref + "#product-direct-cod"}'), "Marketplace cards must present real add-to-cart and buy-now actions");
assert.ok(catalogue.includes('const detailHref = productHrefPrefix + "/" + product.slug;') && catalogue.includes('productHrefPrefix === "/marketplace" ? ('), "Plant Market must navigate to its own product details without promising an instant purchase");
assert.ok(catalogue.includes("recordListingClick(); onAddToCart();"), "Add to Cart must retain listing-click ranking signals");
assert.ok(catalogue.includes('rpc("add_marketplace_cart_item"') && catalogue.includes("p_quantity: 1"), "Card purchase uses the server-validated cart RPC");
assert.ok(catalogue.includes('resolveMarketplaceCartUser()'), "Card purchase must distinguish guests from authenticated users");
assert.ok(catalogue.includes("showStickyCart") && catalogue.includes('href="/checkout"') && catalogue.includes("setCartBarDismissed(true)"), "Added products must expose dismissible persistent COD checkout navigation");
assert.ok(catalogue.includes('href="/cart"') && catalogue.includes("cartSummary.units"), "Floating bar shows real cart count and cart navigation");
assert.ok(catalogue.includes("cartNeedsLogin") && catalogue.includes("setCartError"), "Unauthenticated and failed additions must not appear successful");
assert.ok(catalogue.includes('productHrefPrefix !== "/marketplace"'), "Plant Market is not allowed to call Marketplace cart RPC");
assert.ok(page.includes("relatedProducts") && page.includes('.eq("marketplace_channel", "marketplace")'), "Related product cards must show published marketplace items only");
assert.ok(purchase.includes('url.hash === "#product-direct-cod"') && purchase.includes('url.searchParams.get("buyQty")'), "Buy Now links should expand the COD form and preserve quantity");
assert.ok(purchase.includes('role="region" aria-label="কার্টে যোগ করা পণ্যের চেকআউট"'), "Product detail should show persistent cart success bar");
assert.ok(purchase.includes('href="/checkout"') && purchase.includes("COD অর্ডার নিশ্চিত করতে যান"), "Product detail sticky bar should navigate to dedicated COD checkout");
assert.ok(purchase.includes('setCartAdded(false)') && purchase.includes('aria-label="কার্ট বার বন্ধ করুন"'), "Sticky bar should be dismissible");

assert.ok(!purchase.includes("p_quantity: 1"), "Cart selection must never be silently reset to one");
assert.ok(!purchase.includes("quantity: 1"), "Buy Now selection must never be silently reset to one");
for (const required of [
  'select("id,name,slug,image_url,unit,shipping_class,shipping_weight_grams,price,stock,status")',
  "item.image_url",
  "item.slug",
  "unitLabel",
  "item.qty + 1",
  "item.qty - 1",
  "item.price * item.qty",
  "পণ্যের মোট মূল্য",
  "ডেলিভারি চার্জ",
  "Checkout-এ যাচাই করুন",
  "প্রযোজ্য নয়",
  "invalidCart",
]) {
  assert.ok(cart.includes(required), "Cart UX must show real catalogue data and safe totals: " + required);
}
assert.ok(!cart.includes("৳ 100") && !cart.includes("৳100") && !cart.includes("650"), "Cart must not fabricate image-reference delivery or discount values");

assert.ok(route.includes("Number.isSafeInteger(quantity)") && route.includes("quantity > 100"), "API must validate quantity bounds");
assert.ok(route.includes("p_quantity: quantity"), "API must forward the chosen quantity to the secure RPC");
assert.ok(migration.includes("next_quantity > least(product_row.stock, 100)"), "Cart RPC must enforce live stock and max quantity");
assert.ok(guestGuardMigration.includes("before insert on public.marketplace_orders"), "Direct COD order inserts must run the anonymous buyer-only guard");
assert.ok(guestGuardMigration.includes("execute function public.require_guest_checkout_buyer_identity()"), "Direct COD orders must reuse the database-enforced guest buyer identity guard");
assert.ok(purchase.includes('aria-live="polite" className="text-sm font-black tabular-nums text-emerald-950">৳{numberBN(displayProductTotal ?? 0)}'), "Mobile sticky price must reflect the live custom quantity preview");
assert.ok(!purchase.includes('aria-live="polite" className="text-sm font-black tabular-nums text-emerald-950">৳{numberBN(productTotal ?? 0)}'), "Mobile sticky price must not show the committed quantity while a custom quantity is being previewed");
console.log("Marketplace product purchase-options contracts passed.");
