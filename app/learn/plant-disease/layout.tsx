import type {Metadata} from "next";

const siteUrl=(process.env.NEXT_PUBLIC_SITE_URL||"https://agriva.com.bd").replace(/\/$/,"");
const pageUrl=siteUrl+"/learn/plant-disease";

const structuredData={
  "@context":"https://schema.org",
  "@type":"WebPage",
  "@id":pageUrl+"#webpage",
  url:pageUrl,
  name:"ফসলের রোগ শনাক্তকরণ শিক্ষা | ধান, গম, সবজি ও ফলের রোগ",
  description:"বাংলাদেশে ধান, গম, টমেটো, আলু, বেগুনসহ ফসলের রোগের লক্ষণ, সম্ভাব্য কারণ, প্রতিরোধ ও সমন্বিত ব্যবস্থাপনা (IPM) শেখার গাইড। শুধু লক্ষণ দেখে রোগ নিশ্চিত নয়।",
  inLanguage:"bn-BD",
  isPartOf:{"@id":siteUrl+"/#website"},
  about:{"@type":"Thing","name":"বাংলাদেশের ফসলের রোগ, লক্ষণ ও সমন্বিত বালাই ব্যবস্থাপনা"},
  breadcrumb:{"@id":pageUrl+"#breadcrumb"},
};

const breadcrumbJsonLd={
  "@context":"https://schema.org",
  "@type":"BreadcrumbList",
  "@id":pageUrl+"#breadcrumb",
  itemListElement:[
    {"@type":"ListItem",position:1,name:"হোম",item:siteUrl+"/"},
    {"@type":"ListItem",position:2,name:"কৃষি শেখার কেন্দ্র",item:siteUrl+"/learn"},
    {"@type":"ListItem",position:3,name:"ফসলের রোগ শনাক্তকরণ শিক্ষা",item:pageUrl},
  ],
};

export const metadata:Metadata={
  title:"ফসলের রোগ শনাক্তকরণ শিক্ষা | ধান, গম, সবজি ও ফলের রোগ",
  description:"বাংলাদেশে ধান, গম, টমেটো, আলু, বেগুনসহ ফসলের রোগের লক্ষণ, সম্ভাব্য কারণ, প্রতিরোধ ও সমন্বিত ব্যবস্থাপনা (IPM) শেখার গাইড। শুধু লক্ষণ দেখে রোগ নিশ্চিত নয়।",
  alternates:{canonical:"/learn/plant-disease"},
  openGraph:{title:"Plant Disease Learning Lab | AGRIVA",description:"বাংলাদেশের ফসলের রোগের লক্ষণ, সম্ভাব্য কারণ, IPM এবং নিরাপদ কৃষি পরামর্শের শেখার কেন্দ্র।",url:"/learn/plant-disease",type:"website",locale:"bn_BD"},
  keywords:["ফসলের রোগ","ধানের রোগ","টমেটোর রোগ","আলুর মড়ক","plant disease Bangladesh","IPM","রোগের লক্ষণ"],
};

export default function PlantDiseaseLayout({children}:{children:React.ReactNode}){
  const safeStructuredData=JSON.stringify([structuredData,breadcrumbJsonLd]).replace(/</g,"\\u003c");
  return <>{children}<script type="application/ld+json" dangerouslySetInnerHTML={{__html:safeStructuredData}} /></>;
}
