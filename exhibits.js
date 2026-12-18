// Each exhibit has its own state. All data is local and contains no user records.
(() => {
  "use strict";
  const number = n => n.toLocaleString("en-US");
  const money = n => "$" + number(n);
  const tabs = (labels, label, initial=0) =>
    `<div class="options" role="group" aria-label="${label}">${labels.map((v,i)=>`<button type="button" data-index="${i}" aria-pressed="${initial===i}">${v}</button>`).join("")}</div>`;
  const fact = (label,value,detail="") =>
    `<div class="reading"><small>${label}</small><strong>${value}</strong><span>${detail}</span></div>`;
  const track = (value,max) => `<div class="meter" aria-hidden="true"><i style="width:${100*value/max}%"></i></div>`;
  const result = (title,text) => `<div class="finding"><strong>${title}</strong><span>${text}</span></div>`;
  function install(root, controls, draw) {
    root.innerHTML = `<div class="lab-controls">${controls}</div><div class="output" aria-live="polite" aria-atomic="true"></div>`;
    const output = root.querySelector(".output");
    const update = () => {
      const state = [...root.querySelectorAll(".options")].map(group=>Number(group.querySelector('[aria-pressed="true"]').dataset.index));
      output.innerHTML = draw(...state);
      window.lunar.refresh();
    };
    root.addEventListener("click",event=>{
      const button = event.target.closest(".options button");
      if (!button) return;
      button.parentElement.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b===button)));
      update();
    });
    root.addEventListener("change",update);
    update();
  }
  const demos = {
    "smart-course-planner"(root) {
      install(root,tabs(["Section A · Tue","Section B · Thu"],"Statistics section"),i=>{
        const schedule = `<div class="schedule"><div><small>Tuesday</small><div class="slots">
          <span class="event">Programming lab<br>9:00–10:30</span>${i?"":'<span class="event collision">Statistics A<br>10:00–11:00</span>'}</div></div>
          <div><small>Thursday</small><div class="slots">${i?'<span class="event fits">Statistics B<br>10:00–11:00</span>':'<span class="available">Open morning</span>'}</div></div></div>`;
        return schedule + (i ? result("Section B fits","Thursday is open. Completing this section would satisfy the same three-credit quantitative requirement as section A.") : result("30-minute conflict","The lab runs until 10:30 on Tuesday. Section A starts at 10:00. Try section B to keep the lab and meet the same requirement."));
      });
    },
    "campus-homes"(root) {
      const towns=window.TOWNS;
      const input=(label,choice)=>`<label>${label}<select>${towns.map((t,i)=>`<option value="${i}" ${t.label===choice?"selected":""}>${t.label}</option>`).join("")}</select></label>`;
      const ceiling=Math.max(...towns.map(t=>t.medianPrice));
      install(root,input("First town","Champaign, IL")+input("Second town","Urbana, IL"),()=>{
        const [a,b]=[...root.querySelectorAll("select")].map(el=>towns[el.value]);
        const gap=Math.abs(a.medianPrice-b.medianPrice);
        return '<div class="pair">'+[a,b].map(t=>fact(t.label,money(t.medianPrice),track(t.medianPrice,ceiling)+
          `Median of ${number(t.validPriceSales)} qualifying prices<br>${number(t.sales)} completed sales<br>Middle 50% · ${money(t.q1Price)} – ${money(t.q3Price)}`)).join("")+"</div>"+
          (a===b?result("Same town selected","Choose a second town to compare its prices."):result(money(gap)+" median gap",`${(a.medianPrice>b.medianPrice?a:b).label} had the higher median sale price in this sample.`));
      });
    },
    "forge-poster"(root) {
      install(root,tabs(["Mass change","Flight time"],"Engineering question"),i=>
        '<div class="pair">'+fact("Camera A","0.85 kg","Original configuration")+fact("Camera B","1.30 kg","Proposed configuration")+'</div>'+
        (i?result("More evidence needed","We have a baseline test for A. To estimate minutes lost, we need an endurance test for B under comparable conditions or a validated model relating mass to flight time."):
        result("+0.45 kg","Subtract the original camera mass from the replacement mass. With all other components unchanged, the drone gains 450 grams.")));
    },
    "an1-presentation"(root) {
      const rows=[["Sutter",1830,23],["Contra Costa",84394,1207],["Yuba",1714,26],["Riverside",107562,2189],["San Joaquin",30633,644]];
      install(root,tabs(["EVs per port","Registered EVs","Public ports"],"Rank counties by"),i=>{
        const value=([,ev,ports])=>[ev/ports,ev,ports][i];
        const sorted=[...rows].sort((a,b)=>value(b)-value(a));
        return '<div class="county-list">'+sorted.map(row=>
          `<div class="county"><span>${row[0]}</span>${track(value(row),value(sorted[0]))}<b>${i?number(value(row)):value(row).toFixed(2)}</b></div>`).join("")+'</div>'+
          result(["Sutter leads on vehicles per port","Riverside has the most EVs in this group","Riverside has the most ports in this group"][i],
            ["1,830 vehicles divided by 23 ports gives 79.57. A small denominator puts Sutter ahead of much larger markets.","Riverside has 107,562 plug-in vehicles and 2,189 eligible ports. Its ratio is 49.14 vehicles per port.","Port counts measure supply. To estimate queues, we would also need actual charging sessions and time in use."][i]);
      });
    },
    "retail-pricing"(root) {
      install(root,tabs(["Sum both rows","Count each group once"],"Sales aggregation"),i=>
        '<div class="pair">'+fact("City price","$2.19","Shared sales · $2,742.86")+fact("Rural price","$2.25","Shared sales · $2,742.86")+'</div>'+
        (i ? result("$2,742.86 in sales","The two records share an item, quarter and division. Keep one sales amount after confirming the match. Both suggested prices remain available for comparison."):
        result("$5,485.72 double-counts sales","Adding $2,742.86 twice is tempting because the prices differ. The two rows describe the same sales amount. Switch to counting each group once.")));
    },
    "life-english"(root) {
      const cards=[
        ["Dining","Ask for rice in place of fries.","Could I get rice instead of fries?","Could I get oat milk instead?"],
        ["Conversation","You missed what someone just said.","Sorry, could you say that again?","Could you explain that last part again?"],
        ["Checkout","Ask the cashier for a receipt.","Could I get a receipt, please?","Could I get an itemized receipt, please?"]
      ];
      let current=0, seen=0;
      const labels=["Again","Hard","Good","Easy"];
      function show(open=false,feedback="") {
        const [scene,prompt,phrase,variation]=cards[current];
        root.innerHTML=tabs(cards.map(c=>c[0]),"Practice scene",current)+
          `<div class="recall"><small>${scene} / 0${current+1}</small><h3>${prompt}</h3>
          ${open? `<p class="answer">${phrase}</p><p>Another way to use it<br><b>${variation}</b></p>
            <p>How easily did it come to mind?</p><div class="ratings">${labels.map(label=>`<button type="button" data-grade="${label}">${label}</button>`).join("")}</div>`:
            '<button type="button" class="reveal-answer">Reveal response ↓</button>'}</div>
          <div role="status" class="practice-status">${feedback || "No microphone needed. Try saying it to yourself."}</div>`;
      }
      root.addEventListener("click",e=>{
        const b=e.target.closest("button");
        if(!b)return;
        let target;
        if(b.dataset.index!==undefined) {
          current=Number(b.dataset.index);show();target='[aria-pressed="true"]';
        } else if(b.dataset.grade) {
          const previous=cards[current][0];
          current=(current+1)%cards.length;
          show(false,`${previous} · ${b.dataset.grade} / Reviews this visit · ${++seen}`);
          target=".reveal-answer";
        } else {
          show(true);target=".ratings button";
        }
        root.querySelector(target).focus({preventScroll:true});
        window.lunar.refresh();
      });
      show();
    },
    "zillow-research"(root) {
      const metrics=["Views","Saves","Shares"],lift=[84,77,93];
      install(root,tabs(metrics,"Shopper engagement"),i=>
        '<div class="pair">'+fact("Matched listing","100",track(100,200)+"Reference index")+
        fact("Showcase listing",100+lift[i],track(100+lift[i],200)+metrics[i]+" index")+'</div>'+
        result(lift[i]+"% more "+metrics[i].toLowerCase(), "This comparison covers the full Showcase package. To isolate staging, we would need comparable Showcase listings with and without that feature."));
    },
    "inventory-research"(root) {
      install(root,tabs(["4 shirts left","54 shirts left"],"Stock remaining")+tabs(["Next day","Two weeks"],"Time until delivery",1),(i,j)=>{
        const stock=[4,54][i],days=[1,14][j],cover=stock*7/18;
        return '<div class="pair">'+fact("Estimated supply",cover.toFixed(1)+" days","At last week’s pace")+fact("Delivery time",days+(days>1?" days":" day"),"Assumed lead time")+'</div>'+
          (cover<days ? result("Check the shelf now","Four shirts could sell out before delivery. Verify the count and ask about an earlier shipment before committing cash.") :
            result("There is time to check",i?"Fifty-four shirts would last three weeks at this pace. Check for changes in demand before buying more.":"A next-day shipment could arrive before the last shirt sells. The margin is small, so confirm the count and the delivery date."));
      });
    }
  };
  window.mountExhibit=(slug,root)=>demos[slug](root);
})();
