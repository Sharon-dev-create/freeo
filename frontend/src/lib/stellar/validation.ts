export function utf8Bytes(value:string){return new TextEncoder().encode(value).length;}
export function validateHandle(handle:string){if(!/^[a-z][a-z0-9_]{2,23}$/.test(handle))return "Use 3–24 characters: lowercase letters, numbers and underscores; begin with a lowercase letter.";return null;}
export function validateBio(bio:string){return utf8Bytes(bio)>160?"Your bio must be 160 UTF-8 bytes or fewer.":null;}
export function validatePost(body:string){
  if(!body.trim())return "Write something before publishing.";
  if(utf8Bytes(body)>280)return "Your post must be 280 UTF-8 bytes or fewer.";
  return null;
}
