const USERS={clerk:{u:'clerk',p:'clerk123',role:'clerk'},
             phleb:{u:'phleb101',p:'phleb123',role:'phleb'},
             lab:{u:'labop',p:'lab123',role:'lab'},
             admin:{u:'admin',p:'admin123',role:'admin'}};
function login(role,u,p){
  const R=USERS[role]; if(R && R.u===u && R.p===p){
    localStorage.setItem('labUser', JSON.stringify({role,u,ts:Date.now()}));
    const next=new URLSearchParams(location.search).get('next') || `/panel/${role==='phleb'?'phleb':role}.html`;
    location.href=next; return true;
  } return false;
}
function logout(){localStorage.removeItem('labUser');location.href='/panel/login.html';}
function currentUser(){try{return JSON.parse(localStorage.getItem('labUser')||'{}');}catch(_){return {};}}
function requireRole(role){const me=currentUser(); if(!me.role|| (role && me.role!==role)){const nxt=encodeURIComponent(location.pathname+location.search); location.href=`/panel/login.html?next=${nxt}`;}}
