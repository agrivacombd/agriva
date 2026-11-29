import { NextRequest,NextResponse } from "next/server";
import { DEFAULT_ORDER_CONFIRMATION_SMS_TEMPLATE, sendOrderConfirmationSms } from "@/lib/sms/order-confirmation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { notifyPlantMarketSeller } from "@/lib/sms/seller-order-notification";
import { getVerifiedAuthPhone, normalizeBangladeshE164 } from "@/lib/auth/verified-phone";
const clean=(v:unknown,n:number)=>typeof v==="string"?v.trim().slice(0,n):"";
export async function POST(request:NextRequest){
 const supabase=await createSupabaseServerClient();const {data:{user},error:authError}=await supabase.auth.getUser();
 if(authError||!user)return NextResponse.json({error:"লগইন করে Plant Market অর্ডার করুন।"},{status:401});
 const verifiedPhone=getVerifiedAuthPhone(user);
 if(!verifiedPhone)return NextResponse.json({error:"অর্ডার নিশ্চিত করতে আগে আপনার মোবাইল নম্বর OTP দিয়ে Verify করুন।",code:"PHONE_VERIFICATION_REQUIRED"},{status:428});
 const body=await request.json().catch(()=>null);
 if(!body||typeof body!=="object")return NextResponse.json({error:"Checkout তথ্য সঠিক নয়।"},{status:400});
 const key=clean(body.idempotencyKey,100);
 if(!/^[A-Za-z0-9_-]{16,100}$/.test(key))return NextResponse.json({error:"Checkout key সঠিক নয়। আবার চেষ্টা করুন।"},{status:400});
 const {data:settings,error:settingsError}=await supabase.rpc("get_public_site_settings");
 if(settingsError)return NextResponse.json({error:"Checkout settings যাচাই করা যাচ্ছে না।"},{status:503});
 const cod=(settings??[]).find((x:{key:string;value:string})=>x.key==="cod_enabled");
 if(cod?.value!=="true")return NextResponse.json({error:"Cash on Delivery বর্তমানে বন্ধ আছে।"},{status:403});
 const raw=body.shippingAddress&&typeof body.shippingAddress==="object"&&!Array.isArray(body.shippingAddress)?body.shippingAddress as Record<string,unknown>:{};
 const address={fullName:clean(raw.fullName,100),phone:clean(raw.phone,20),division:clean(raw.division,80),district:clean(raw.district,80),upazila:clean(raw.upazila,100),unionOrArea:clean(raw.unionOrArea,100),villageRoadHouse:clean(raw.villageRoadHouse,200),landmark:clean(raw.landmark,160),postalCode:clean(raw.postalCode,20),deliveryInstructions:clean(raw.deliveryInstructions,300)};
 if(!address.fullName||!address.phone||!address.division||!address.district||!address.upazila||!address.unionOrArea||!address.villageRoadHouse)return NextResponse.json({error:"নাম, মোবাইল, বিভাগ, জেলা, উপজেলা, এলাকা ও সম্পূর্ণ ঠিকানা দিন।"},{status:400});
 const normalized=normalizeBangladeshE164(address.phone);
 if(!normalized)return NextResponse.json({error:"সঠিক বাংলাদেশি মোবাইল নম্বর দিন।"},{status:400});
 if(normalized!==verifiedPhone)return NextResponse.json({error:"ডেলিভারি নম্বরটি আপনার Verified Account নম্বরের সঙ্গে মিলছে না। Account Information থেকে নম্বর পরিবর্তন করে Verify করুন।",code:"PHONE_MISMATCH"},{status:409});
 const shippingAddress={...address,phone:normalized,address:[address.upazila,address.unionOrArea,address.villageRoadHouse].filter(Boolean).join(", ")};
 const {data,error}=await supabase.rpc("plant_market_finalize_checkout",{p_shipping_address:shippingAddress,p_idempotency_key:key});
 if(error){console.error("Plant Market checkout failed",{code:error.code||"unknown"});return NextResponse.json({error:"Plant Market checkout সম্পন্ন হয়নি। কার্ট ও স্টক যাচাই করে আবার চেষ্টা করুন।"},{status:409});}
 if(!data.replayed){const smsTemplate=String((settings??[]).find((setting:{key:string;value:string})=>setting.key==="order_confirmation_sms_template")?.value??DEFAULT_ORDER_CONFIRMATION_SMS_TEMPLATE);await Promise.allSettled([sendOrderConfirmationSms(normalized,String(data.checkoutId),Number(data.total),smsTemplate),...(Array.isArray(data.orderIds)?data.orderIds.map((id:unknown)=>notifyPlantMarketSeller(String(id))):[])]);}
 return NextResponse.json({checkoutId:data.checkoutId,orderIds:data.orderIds,total:Number(data.total),replayed:Boolean(data.replayed)});
}