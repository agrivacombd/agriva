import { NextRequest,NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { checkModuleAccess } from "@/lib/authz/module-access";
import { sanitizeProductDescription } from "@/lib/marketplace/product-description";
import { BASOR_LOTA_SEO_SLUG, normalizeEnglishProductSlug } from "@/lib/plant-market/product-slugs";
import { productNameToSlug } from "@/lib/marketplace/product-slug";
const CATEGORIES:Record<string,string>={"indoor-outdoor-plants":"ইনডোর ও আউটডোর গাছ","fruit-plants":"ফলের গাছ ও চারা","flower-plants":"ফুলের গাছ ও চারা","seeds-saplings":"বীজ ও চারা","cactus-succulents":"ক্যাকটাস ও সাকুলেন্ট","pots-planters":"টব ও প্ল্যান্টার","gardening-supplies":"বাগানের উপকরণ","soil-compost":"মাটি ও কম্পোস্ট"};
export async function POST(request:NextRequest){
 const supabase=await createSupabaseServerClient();const {data:{user},error:authError}=await supabase.auth.getUser();
 if(authError||!user)return NextResponse.json({error:"Login required"},{status:401});
 const [{data:profile,error:profileError},access]=await Promise.all([
  supabase.from("gardener_profiles").select("verification_status").eq("user_id",user.id).maybeSingle(),
  checkModuleAccess("plant_market","create",{type:"global"})
 ]);
 if(profileError)return NextResponse.json({error:"Gardener verification unavailable"},{status:503});
 if(profile?.verification_status!=="verified")return NextResponse.json({error:"Verified Plant Market gardener identity required."},{status:403});
 if(!access.allowed)return NextResponse.json({error:"Verified Plant Market seller approval required."},{status:access.reason==="authorization_unavailable"?503:access.reason==="unauthenticated"?401:403});
 const body=await request.json().catch(()=>null);if(!body||typeof body!=="object")return NextResponse.json({error:"Invalid product"},{status:400});
 const name=typeof body.name==="string"?body.name.trim():"",categorySlug=typeof body.category_slug==="string"?body.category_slug:"",rawDescription=typeof body.description==="string"?body.description.trim():"",description=sanitizeProductDescription(rawDescription),regularPrice=Number(body.price),discountAmount=body.discount_amount===undefined||body.discount_amount===""?0:Number(body.discount_amount),price=regularPrice-discountAmount,stock=Number(body.stock),unit=typeof body.unit==="string"?body.unit:"piece",imageUrl=typeof body.image_url==="string"&&body.image_url.trim()?body.image_url.trim():null;
 const seoTitle=String(body.seo_title||"").trim(),seoDescription=String(body.seo_description||"").trim(),focusKeyword=String(body.focus_keyword||"").trim(),relatedKeywords=String(body.related_keywords||"").split(",").map((value:string)=>value.trim()).filter(Boolean).slice(0,10),highlights=String(body.highlights||"").split(/\r?\n/).map((value:string)=>value.trim()).filter(Boolean).slice(0,5),brand=String(body.brand||"").trim(),origin=String(body.origin||"").trim(),usageInstructions=String(body.usage_instructions||"").trim(),imageAlt=String(body.image_alt||"").trim();
 if(name.length<2||name.length>160||!CATEGORIES[categorySlug]||!Number.isFinite(regularPrice)||regularPrice<=0||!Number.isFinite(discountAmount)||discountAmount<0||discountAmount>=regularPrice||!Number.isFinite(price)||price<=0||!Number.isInteger(stock)||stock<0||!["piece","pot","pack","tray"].includes(unit)||rawDescription.length>5000||description.length>5000||seoTitle.length>70||seoDescription.length>200||focusKeyword.length>100||relatedKeywords.some((value:string)=>value.length>80)||brand.length>120||origin.length>120||highlights.some((value:string)=>value.length>200)||usageInstructions.length>2000||imageAlt.length>180)return NextResponse.json({error:"পণ্যের নাম, Plant Market category, মূল্য, মজুত ও একক যাচাই করুন।"},{status:400});
 if(imageUrl){try{const image=new URL(imageUrl),base=new URL(process.env.NEXT_PUBLIC_SUPABASE_URL||""),prefix=`/storage/v1/object/public/plant-product-images/${user.id}/`,fileName=image.pathname.startsWith(prefix)?image.pathname.slice(prefix.length):"",validFile=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(?:jpg|png|webp)$/i.test(fileName);if(image.protocol!=="https:"||image.origin!==base.origin||!validFile||image.search||image.hash)return NextResponse.json({error:"শুধু নিজের Plant Market account থেকে আপলোড করা ছবি ব্যবহার করুন।"},{status:400});}catch{return NextResponse.json({error:"ছবির URL সঠিক নয়।"},{status:400});}}
 const requestedSlug=typeof body.seo_slug==="string"?body.seo_slug.trim():"";
 if(requestedSlug&&(requestedSlug.length>90||requestedSlug.length<3||requestedSlug!==normalizeEnglishProductSlug(requestedSlug)))return NextResponse.json({error:"SEO URL Slug ইংরেজি ছোট হাতের অক্ষর, সংখ্যা ও হাইফেন দিয়ে ৩–৯০ অক্ষরে লিখুন।"},{status:400});
 if(requestedSlug===BASOR_LOTA_SEO_SLUG)return NextResponse.json({error:"এই SEO slug আগে থেকেই ব্যবহৃত হচ্ছে। অন্য URL নির্বাচন করুন।"},{status:409});
 const scientificName=typeof body.scientific_name==="string"?body.scientific_name:"";
 // Bengali names must never lose vowel marks and become unreadable URLs.
 const slugBase=productNameToSlug(name)||normalizeEnglishProductSlug(scientificName)||"plant";
 let data: Record<string, unknown> | null = null;
 let error: { code?: string } | null = null;
 for(let attempt=1;attempt<=(requestedSlug?1:25);attempt+=1){
  const suffix=attempt===1?"":`-${attempt}`;
  const slug=requestedSlug||`${slugBase.slice(0,90-suffix.length)}${suffix}`;
  const result=await supabase.from("plant_market_products").insert({seller_id:user.id,name,slug,scientific_name:String(body.scientific_name||"").trim().slice(0,160)||null,category_slug:categorySlug,category:CATEGORIES[categorySlug],plant_size:String(body.plant_size||"").trim().slice(0,80)||null,pot_size:String(body.pot_size||"").trim().slice(0,80)||null,plant_age:String(body.plant_age||"").trim().slice(0,80)||null,sunlight:String(body.sunlight||"").trim().slice(0,300)||null,watering:String(body.watering||"").trim().slice(0,300)||null,flowering_season:String(body.flowering_season||"").trim().slice(0,120)||null,delivery_area:String(body.delivery_area||"").trim().slice(0,160)||null,description,seo_title:seoTitle||null,seo_description:seoDescription||null,focus_keyword:focusKeyword||null,seo_keywords:relatedKeywords,brand:brand||null,origin:origin||null,highlights,usage_instructions:usageInstructions||null,image_alt:imageAlt||null,price,original_price:discountAmount>0?regularPrice:null,stock,unit,image_url:imageUrl,status:"draft"}).select("id,name,slug,category,category_slug,image_url,status").single();
  if(!result.error){data=result.data as Record<string,unknown>;error=null;break;}
  error=result.error;
  if(result.error.code!=="23505"||requestedSlug)break;
 }
 if(error?.code==="23505")return NextResponse.json({error:"এই SEO URL আগে থেকেই ব্যবহৃত বা সংরক্ষিত। অন্য slug দিন।"},{status:409});
 if(error){console.error("Plant Market product creation failed",{code:error.code||"unknown"});return NextResponse.json({error:"Plant Market পণ্য সংরক্ষণ করা যায়নি। Database migration ও তথ্য যাচাই করুন।"},{status:400});}
 return NextResponse.json({product:data},{status:201});
}