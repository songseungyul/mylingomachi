import catalog from './films.json';

// Hashes come from the audio bank. Edited lines fall back to ordinary speech.
interface Film { lesson:string; portrait?:string; size:number[]; lines:string[] }
const films:Record<string,Film>=catalog;
function filmUrl(actor:string,key:string){
  // A change of portrait changes the framing, even when the audio key
  // stays the same. Give those clips their own browser cache entry.
  const {portrait}=films[actor];
  return './films/'+actor+'/'+key+'.mp4'+(portrait?'?portrait='+encodeURIComponent(portrait):'');
}

export function filmFor(actor:string,key:string){
  if(films[actor]?.lines.includes(key))return filmUrl(actor,key);
}

export function listeningFilmFor(actor:string,lesson:string){
  if(films[actor]?.lesson===lesson)return filmUrl(actor,'listen');
}

// One base character can have several jobs. Only this role uses the
// dedicated portrait in place of a snapshot of the walk mesh.
export function filmPortraitFor(actor:string,lesson:string){
  const film=films[actor];
  if(film?.lesson===lesson)return film.portrait;
}

export function filmSize(actor:string){
  return films[actor]?.size;
}
