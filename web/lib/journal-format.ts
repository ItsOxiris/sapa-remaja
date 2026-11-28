/** Optional user-authored title stored with the existing private journal text.
 * No extra storage, inference, or separate disclosure. Untitled legacy entries remain unchanged. */
const PREFIX = "Judul: ";
export function joinJournal(title: string, body: string): string {
  const clean = title.trim().replace(/[\r\n]+/g, " ").slice(0, 100);
  return clean ? PREFIX + clean + "\n\n" + body.trim() : body.trim();
}
export function splitJournal(content: string): {title: string; body: string} {
  if (content.startsWith(PREFIX)) {
    const end = content.indexOf("\n\n");
    if (end > PREFIX.length) return {title: content.slice(PREFIX.length,end), body: content.slice(end+2)};
  }
  return {title:"",body:content};
}
export function journalTitle(content: string): string {
  const {title,body}=splitJournal(content);
  if(title)return title;
  if(body.startsWith("Refleksi visual"))return "Refleksi visual";
  return "Catatan pribadi";
}
export const JOURNAL_PROMPTS = [
  {label:"Bebas",title:"",prompt:"Apa pun yang ingin kamu tuliskan."},
  {label:"Refleksi harian",title:"Refleksi hari ini",prompt:"Apa yang paling berkesan hari ini?"},
  {label:"Rasa syukur",title:"Hal kecil yang kusyukuri",prompt:"Hal kecil apa yang kamu syukuri?"},
  {label:"Pikiran terpendam",title:"Hal yang belum terucap",prompt:"Apa yang ingin kamu sampaikan tetapi belum sempat?"},
  {label:"Mengenal diri",title:"Ruang untuk diriku",prompt:"Apa yang kamu butuhkan sekarang?"},
] as const;
