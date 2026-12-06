import { createScene } from '../dokdo-post-game/scene.mjs';
    import { ribbonStrollRouter } from './ribbon-route.mjs';
    import { SRGBColorSpace, Sprite, SpriteMaterial, TextureLoader } from '../dokdo-post-game/lib/three.module.min.js';
    import { adaptRibbonHost } from './ribbon-village-entry.mjs';
    import { createRibbonJourney, STORAGE_KEY } from './ribbon-village.mjs';
    import { BOUQUETS, WORKBENCH_STORAGE_KEY, svgBouquet } from './ribbon-art.mjs';
    import { mongsilPlayer } from './cast.mjs?v=soft-wool';
    import { decorateRibbonVillage, placePlayerAtFirstImpression } from './ribbon-shop.mjs';

    const byId = (id) => document.getElementById(id);
    const steps = {
      r5: ['꼬미를 만나러 가요', '리본 주문을 골라 주세요.'],
      P: ['리본을 만들어요', '꽃다발에 어울리는 리본을 묶어요.', '작업대 열기'],
      H: ['독도로 출항해요', '완성한 꽃다발을 배에 실어요.', '독도로 가기'],
      B: ['꽃다발을 전해요', '기다리는 친구에게 꽃다발을 건네요.', '꽃다발 전하기'],
      A: ['마을로 돌아가요', '항구에서 배를 타고 돌아와요.', '마을로 돌아가기'],
    };
    const walkLabels = { r5: '꼬미에게 걸어가기', P: '작업대로 걸어가기', H: '출항 부두로 걸어가기', B: '독도 친구에게 걸어가기', A: '귀환 부두로 걸어가기' };
    function button(label, action) {
      const element = document.createElement('button');
      element.type = 'button';
      element.textContent = label;
      element.onclick = action;
      return element;
    }
    let scene, updateDeliveredDisplay;
    let journey;
    let previousOpen = false;
    let priorView;
    let voyage = null;
    let flowerSprite;
    const flowerMaps = new Map();
    const textures = new TextureLoader();
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const dialog = byId('dialog');
    const orders = [
      {
        chapter: 1,
        bouquetId: 'tulip',
        label: '눈금 맞추기 주문',
        tag: '봄 튤립 · 코랄 핑크 리본',
        detail: '천 리본 길이는 그대로, 눈금만 맞춰요.',
        sketch: '<i></i><i></i><i></i><i></i>',
      },
      {
        chapter: 2,
        bouquetId: 'sakura',
        label: '리본 잇기 주문',
        tag: '분홍 벚꽃 · 봄 리본 잇기',
        detail: '두 리본을 이어 붙이고 겹쳐 빼요.',
        sketch: '<i></i><i></i>',
      },
    ];
    function renderTaskSymbol(state) {
      const box = byId('taskSymbol');
      if (state.allDelivered || (state.step !== 'r5' && state.step !== 'P')) {
        box.hidden = true;
        return;
      }
      const ch = state.step === 'P' && state.chapter
        ? state.chapter
        : (state.delivered[1] && !state.delivered[2] ? 2 : 1);
      const bId = state.bouquet[ch] || (ch === 2 ? 'sakura' : 'tulip');
      const b = BOUQUETS[bId] || BOUQUETS.tulip;
      const meter = ch === 1
        ? `<span class="sym-ruler" style="--rib:${b.ribbonColor};--rib-soft:${b.ribbonSoft}"><b></b><i></i><i></i><i></i></span>`
        : `<span class="sym-ruler join" style="--rib:${b.ribbonColor};--rib-soft:${b.ribbonSoft}"><b></b><u></u></span>`;
      box.innerHTML = `
        <span class="sym-bouquet">${svgBouquet(b.id, 'tied', 'task-sym-' + b.id)}</span>
        <span class="sym-meta">
          <span class="sym-who"><img src="../dokdo-post-game/assets/resident-5.png" alt="">꼬미의 대표 꽃다발</span>
          <strong>${b.name} · ${b.ribbonName}</strong>
          ${meter}
        </span>`;
      box.hidden = false;
    }
    function openOrder(state) {
      const heroId = state.delivered[1] && !state.delivered[2] ? 'sakura' : 'tulip';
      const hero = BOUQUETS[heroId];
      const measureOrder = !state.delivered[1];
      const slip = document.createElement('section');
      slip.id = 'orderSlip';
      slip.innerHTML = `<div class="order-head">
        <img src="../dokdo-post-game/assets/resident-5.png" alt="꼬미">
        <div class="order-copy">
          <small>꼬미의 부탁</small>
          <h2>독도 친구에게 꽃다발을 보내요</h2>
          <p>${measureOrder ? '리본 길이는 그대로, 눈금만 바꿔 봐요.' : '두 리본을 이어 꽃다발을 묶어 줄래?'}</p>
        </div>
        ${measureOrder ? '' : `<div class="order-bouquet" aria-hidden="true">${svgBouquet(heroId, 'tied', 'order')}</div>`}
        </div>
        ${measureOrder ? `<div class="ribbon-story" role="img" aria-label="여덟 칸 자에 펼친 코랄 핑크 리본은 가운데 끝선에서 멈춰요. 분홍 리본을 봄 튤립 꽃다발에 묶어요.">
          <div class="ribbon-story-measure" style="--cloth:${hero.ribbonColor};--cloth-light:${hero.ribbonSoft};--cloth-dark:${hero.ribbonDark}">
            <div class="ribbon-story-ruler"><span class="ribbon-roll-start" aria-hidden="true"></span><span class="ribbon-start-pin" aria-hidden="true"></span></div>
            <span class="ribbon-story-start-label">리본 끝선 누르기</span>
          </div><span class="ribbon-story-arrow" aria-hidden="true">→</span>
          <div class="ribbon-story-gift">${svgBouquet(heroId, 'tied', 'order')}<span>독도에 보낼 꽃다발</span></div>
        </div>` : ''}
        <div class="order-options"></div>`;
      const options = slip.querySelector('.order-options');
      for (const { chapter, bouquetId, label, tag, detail, sketch } of orders) {
        if (state.delivered[chapter]) continue;
        const b = BOUQUETS[bouquetId];
        const pick = button(label, () => {
          dialog.close();
          const next = journey.act(chapter);
          if (next.step === 'P' && !next.canAct) journey.travel('P');
        });
        pick.setAttribute('aria-label', label);
        pick.innerHTML = `
          <span class="order-mini-bouquet" aria-hidden="true">${svgBouquet(bouquetId, 'tied', 'ord-' + chapter)}</span>
          <span class="order-card-body">
            <span class="order-tag"><i style="background:${b.ribbonColor}"></i>${tag}</span>
            <strong>${label}</strong>
            <small>${detail}</small>
            <span class="order-sketch" aria-hidden="true">${sketch}</span>
          </span>
          <em class="order-go" aria-hidden="true">선택 →</em>`;
        pick.className = 'order-card order-' + chapter;
        options.append(pick);
      }
      const close = button('잠깐 둘러보기', () => dialog.close());
      close.className = 'quiet-control';
      slip.append(close);
      dialog.replaceChildren(slip);
      scene.stop();
      dialog.showModal();
    }
    function openDeliveryAlbum(state) {
      const album = document.createElement('section');
      album.className = 'ribbon-receipt';
      const title = document.createElement('h2');
      title.textContent = '꽃다발 배달 앨범';
      title.tabIndex = -1;
      const cards = document.createElement('div');
      cards.className = 'order-options';
      for (const { chapter, bouquetId, label } of orders) {
        if (!state.delivered[chapter]) continue;
        const id = state.bouquet[chapter] ?? bouquetId;
        const flowers = BOUQUETS[id];
        const card = button(flowers.name + ' 답장 읽기', () => showReceipt(state, chapter, true));
        card.className = 'order-card order-' + chapter;
        card.setAttribute('aria-label', flowers.name + ' 답장 읽기');
        card.innerHTML = `<span class="order-mini-bouquet" aria-hidden="true">${svgBouquet(id, 'tied', 'album-' + chapter)}</span>
          <span class="order-card-body"><small>${label}</small><strong>${flowers.name}</strong><small>${flowers.ribbonName}</small></span>
          <em class="order-go" aria-hidden="true">답장 읽기</em>`;
        cards.append(card);
      }
      const close = button('가게로 돌아가기', () => dialog.close());
      close.className = 'quiet-control';
      album.append(title, cards, close);
      dialog.replaceChildren(album);
      scene.stop();
      if (!dialog.open) dialog.showModal();
      title.focus();
    }
    function showReceipt(state, chapter = state.chapter, fromAlbum = false) {
      const id = state.bouquet[chapter] ?? orders.find(order => order.chapter === chapter).bouquetId;
      const flowers = BOUQUETS[id];
      const card = document.createElement('section');
      card.className = 'ribbon-receipt';
      card.innerHTML = `<div class="receipt-hero">
        <div class="receipt-gift receipt-keepsake" style="--gift-ribbon:${flowers.ribbonColor}" role="img" aria-label="${flowers.name}에 묶은 ${flowers.ribbonName}">${svgBouquet(id, 'tied', 'receipt')}</div>
        <div class="receipt-message"><small>독도 친구의 답장</small><h2 tabindex="-1">봄이 도착했어요!</h2>
          <p>${chapter === 1 ? '꽃이 반갑게 인사하는 것 같아. 창가에 둘게!' : '예쁜 리본 덕분에 우리 식탁도 봄이 됐어!'}</p></div>
        </div><div class="receipt-details"><b>${flowers.name}</b><span class="receipt-ribbon" style="--gift-ribbon:${flowers.ribbonColor}">${flowers.ribbonName}</span></div>`;
      const back = button('부두로 걸어가기', () => { dialog.close(); journey.travel(); });
      back.className = 'primary';
      const close = button('답장 닫기', () => dialog.close());
      close.className = 'quiet-control';
      if (!state.allDelivered) {
        const pending = orders.find(order => !state.delivered[order.chapter]);
        const next = document.createElement('p');
        next.className = 'receipt-details';
        next.textContent = '마을에 돌아가면 ‘' + pending.label + '’이 기다려요.';
        card.append(next);
      }
      if (fromAlbum) {
        const reopen = button('앨범으로 돌아가기', () => openDeliveryAlbum(state));
        reopen.className = 'primary';
        card.append(reopen);
      } else {
        card.append(back, close);
      }
      dialog.replaceChildren(card);
      scene.stop();
      if (!dialog.open) dialog.showModal();
      card.querySelector('h2').focus();
    }
    function stageAction(state) {
      if (state.step === 'H' || state.step === 'A') {
        if (voyage || !journey.getState().canAct) return;
        if (reducedMotion.matches) { journey.act(); return; }
        const out = state.step === 'H';
        scene.stop();
        scene.world.player.g.visible = false;
        scene.boat.visible = true;
        scene.sail(true);
        document.body.classList.add('ribbon-sailing');
        const finish = () => {
          clearTimeout(voyage);
          voyage = null;
          scene.sail(false);
          scene.boat.visible = false;
          scene.world.player.g.visible = true;
          document.body.classList.remove('ribbon-sailing');
          journey.act();
          if (out) scene.startDokdoArrival();
        };
        voyage = setTimeout(finish, 3500);
        byId('taskSymbol').hidden = true;
        byId('title').textContent = out ? '꽃다발을 싣고 출항해요' : '답장을 들고 마을로';
        byId('hint').textContent = out ? '봄바람을 따라 독도로 가요.' : '독도에서 받은 인사를 꼬미에게 전해요.';
        const skip = button('항해 건너뛰기', finish);
        skip.className = 'primary';
        byId('actions').replaceChildren(skip);
        skip.focus();
        return;
      }
      const next = journey.act();
      if (state.step === 'B' && next.delivered[state.chapter]) showReceipt(next);
    }
    function updateCarriedFlower(state) {
      const id = state.ready[state.chapter] && (state.step === 'H' || state.step === 'B')
        ? state.bouquet[state.chapter] ?? 'tulip' : null;
      flowerSprite.visible = Boolean(id);
      if (!id) return;
      if (!flowerMaps.has(id)) {
        const map = textures.load('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgBouquet(id, 'tied', 'carry')));
        map.colorSpace = SRGBColorSpace;
        flowerMaps.set(id, map);
      }
      if (flowerSprite.material.map !== flowerMaps.get(id)) {
        flowerSprite.material.map = flowerMaps.get(id);
        flowerSprite.material.needsUpdate = true;
      }
    }
    function render(state) {
      if (voyage) return;
      // Passing a different landmark does not change the current task or its touch target.
      const { nearStop, ...taskState } = state;
      const view = JSON.stringify(taskState);
      if (view === priorView) return;
      priorView = view;
      const returningFromWorkbench = previousOpen && !state.open;
      let [title, hint, action] = steps[state.step];
      if (state.step === 'P') {
        let draft;
        try {
          draft = JSON.parse(localStorage.getItem(WORKBENCH_STORAGE_KEY))?.chapters?.[`ch${state.chapter}`];
        } catch {}
        if (Object.hasOwn(BOUQUETS, draft?.selectedBouquet)) {
          title = draft.tied ? '매듭을 묶었어요' : '리본을 이어서 만들어요';
          hint = draft.tied ? '완성한 꽃다발을 들고 나와요.' : `${BOUQUETS[draft.selectedBouquet].name} · 이어서 만들어요.`;
          action = draft.tied ? '완성한 꽃다발 보기' : '리본 작업 이어하기';
        }
      }
      const doneCount = Number(state.delivered[1]) + Number(state.delivered[2]);
      byId('eyebrow').textContent = state.step === 'P' && state.chapter
        ? `주문 ${state.chapter} · 전달 ${doneCount}/2`
        : `꽃다발 전달 ${doneCount}/2`;
      byId('title').textContent = state.allDelivered && state.step === 'r5'
        ? '봄 리본을 모두 전했어요'
        : (state.step === 'r5' && state.canAct ? '꼬미에게 주문을 받아요' : title);
      byId('hint').textContent = state.storageError || (state.allDelivered && state.step === 'r5' ? '독도에 전한 꽃다발의 모습을 가게에 남겼어요.' : hint);
      renderTaskSymbol(state);
      byId('packing').hidden = !state.open;
      updateCarriedFlower(state);
      updateDeliveredDisplay(state);
      if (previousOpen !== state.open) {
        scene.pause(state.open);
        previousOpen = state.open;
      }
      const finished = state.allDelivered && state.step === 'r5';
      if (!finished) scene.walk(state.step);
      const controls = finished ? (state.canAct ? [button('배달 앨범 보기', () => openDeliveryAlbum(journey.getState()))] : [button('꽃다발 보러 가기', () => { scene.walk('r5'); journey.travel('r5'); })]) : state.canAct
        ? state.step === 'r5'
          ? [button('주문 받기', () => openOrder(state))]
          : [button(action, () => stageAction(state))]
        : [button(walkLabels[state.step], () => journey.travel())];
      if (controls.length) controls[0].className = 'primary';
      if (state.step === 'A' && state.delivered[state.chapter]) {
        controls.push(button('답장 다시 보기', () => showReceipt(journey.getState())));
      }
      if (state.step === 'r5' && !doneCount) controls[0]?.classList.add('first-ask-action');
      byId('actions').replaceChildren(...controls);
      if (returningFromWorkbench) controls[0]?.focus({ preventScroll: true });
    }
    try {
      scene = createScene(byId('world'), () => journey?.sync(), { makeStrollRoute: ribbonStrollRouter });
      mongsilPlayer(scene.world);
      updateDeliveredDisplay = decorateRibbonVillage(scene);
      placePlayerAtFirstImpression(scene, STORAGE_KEY);
      flowerSprite = new Sprite(new SpriteMaterial({ transparent: true, alphaTest: .05 }));
      flowerSprite.position.set(.43, .81, .42);
      flowerSprite.scale.set(.66, .9, 1);
      flowerSprite.name = 'ribbon-bouquet';
      scene.world.player.g.add(flowerSprite);
      const ribbonHost = adaptRibbonHost({ iframe: byId('bench') });
      journey = createRibbonJourney({ scene, ribbonHost, onChange: render });
      byId('follow').onclick = () => scene.follow();
      journey.sync();
      if (new URLSearchParams(location.search).has('qa')) window.ribbonQA = { scene, journey };
    } catch (error) {
      byId('title').textContent = '마을을 열지 못했어요';
      byId('hint').textContent = error.message;
      console.error(error);
    }
