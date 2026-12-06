import {button} from '../dotori-choroki-claude/choroki.mjs';
import {createKkotbiVillageAdapter, createEavesSignTextureCanvas, validateAndNormalizeResult} from './cloth-sign-village-host.mjs';

const activityUrl = new URL('./cloth-sign.html', import.meta.url).href;
const portrait = new URL('./assets/kkotbi.webp', import.meta.url).href;
const valid = result => validateAndNormalizeResult(result).ok;

function openSign({stage,saved,keep,done}) {
 if (valid(saved.sign)) {
  stage.textContent = '천 간판을 다 만들었어요.';
  done('강가에서 간판을 걸어요.');
  return;
 }
 stage.append(button('천 간판 만들기', () => {
  const overlay = document.createElement('dialog');
  overlay.setAttribute('aria-label','꽃비의 천 간판 작업대');
  overlay.style.cssText = 'width:100vw;max-width:none;height:100dvh;max-height:none;padding:0;border:0;background:transparent';
  const adapter = createKkotbiVillageAdapter({
   missionUrl:activityUrl,
   onCancel:() => overlay.close(),
   onComplete({result}) {
    keep({sign:result});
    stage.replaceChildren('천 간판을 다 만들었어요.');
    done('강가에서 간판을 걸어요.');
    overlay.close();
   }
  });
  overlay.addEventListener('close', () => {adapter.destroy();overlay.remove();}, {once:true});
  document.body.append(overlay);
  overlay.showModal();
  adapter.openWorkbench({container:overlay});
 },true));
}

function draw(result) {
 const sign = createEavesSignTextureCanvas(result.sign);
 return {face:sign,card:sign};
}

export default {
 key:'dotori-choroki-kkotbi-village:v1',unit:'5-2 소수의 곱셈',title:'꽃비의 천 간판',
 resident:'꽃비',portrait,home:'r4',homeName:'꽃비 가게 앞',homeApproach:[-.85,0],
 object:'빈 나무 간판틀',risk:'가로와 세로에 꼭 맞게 천을 준비해요.',
 objectArt:'<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M16 27h68v46H16z" fill="#ead6a3" stroke="#9a6f4d" stroke-width="6"/><path d="m32 27 18-15 18 15" fill="none" stroke="#9a6f4d" stroke-width="4"/></svg>',
 request:'이 틀에 꼭 맞게 천을 잘라 줄래?',chorokiLine:'가로와 세로를 재서 꼭 맞출게!',
 workTitle:'천 간판을 만들어요',workPlace:'꽃비의 천 작업대',sealButton:'간판 완성하기',
 sealed:'고른 색과 무늬로 천 간판을 만들었어요.',
 steps:[{title:'틀에 맞는 천을 만들어요',run:openSign}],
 showTitle:'완성한 천 간판을 걸어요',
 helper:{name:'꽃비',portrait,line:'틀에 꼭 맞으니 바람이 불어도 모양이 잘 보여!'},
 reply:'내 가게를 바로 알아보겠어. 고마워!',chorokiReply:'셀 수 있는 작은 칸으로 넓이를 구했어.',
 doneTitle:'꽃비의 천 간판이 걸렸어요',resultAlt:'고른 색과 무늬로 꾸민 천 간판',
 notes:['가로 1.2 m와 세로 0.8 m를 곱해 천의 넓이를 구해요.','천의 넓이는 0.96 m²예요.'],
 exhibitKind:'cloth-sign',exhibitSpot:[8.2,16.2],homeSignSpot:[16.1,12.6],
 landscape:[['kkotbi',16.65,11.15,1.95],['hydrangea',17.1,12.35,.57]],
 result:work=>work[0]?.sign,check:valid,draw,
};
