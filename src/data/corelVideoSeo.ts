import type { VideoRow } from "./corelCourses";

// Aparat publication timestamps in local Iranian time and durations in seconds.
const details: Record<string, [string, number, string]> = {
  ytYW9: ["2022-05-29T20:40:25+04:30",4194,"آموزش طراحی با کورل‌دراو برای برش لیزر، از ترسیم طرح برداری تا آماده‌سازی فایل برای کارگاه."],
  e202a4k: ["2021-08-12T10:52:40+04:30",402,"آموزش آماده‌سازی نوشته در کورل‌دراو برای حکاکی لیزری روی پلاک، تابلو و قطعات تزئینی."],
  j34j9ux: ["2021-07-28T17:07:48+04:30",347,"پنج مرحله آماده‌سازی عکس در کورل‌دراو برای حک لیزری و تبدیل تصویر به طرح مناسب حکاکی."],
  r34nl6e: ["2015-09-28T22:03:40+03:30",1543,"آموزش پروژه‌محور طراحی جعبه چوبی در کورل‌دراو و آماده‌سازی قطعات برای برش لیزری ورق MDF."],
  n98zg1e: ["2023-03-07T20:15:41+03:30",599,"روش ذخیره طرح کورل برای دستگاه لیزر و آشنایی با خروجی‌های CDR، AI، RLD و DXF برای انتقال فایل بین نرم‌افزارها."],
};

export function videoInfo([id,name]: VideoRow) {
  if (!Object.hasOwn(details,id)) return null;
  const [uploadDate,seconds,description] = details[id];
  return {
    "@type":"VideoObject", name, description, uploadDate, seconds,
    duration:"PT"+seconds+"S", inLanguage:"fa", isAccessibleForFree:true,
    thumbnailUrl:"https://tarhdxf.ir/corel-video/"+id+".webp",
    embedUrl:"https://www.aparat.com/video/video/embed/videohash/"+id+"/vt/frame",
  };
}
export function videoSitemap(rows: VideoRow[]) {
  const escape = (s:string) => s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
  return rows.flatMap(row=>{
    const info=videoInfo(row);
    return info ? [{title:escape(info.name),description:escape(info.description),thumbnail_loc:info.thumbnailUrl,
      player_loc:info.embedUrl,duration:info.seconds,publication_date:info.uploadDate}] : [];
  });
}
