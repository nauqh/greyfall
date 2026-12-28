import { useEffect, useRef, useState, type RefObject } from "react";

import type { AtlasApi, MenuView } from "../../game/AtlasScene";
import { packUrl } from "../../game/art";
import { ItemIcon } from "./ItemIcon";
import { KeyHints, SidePanel, useCursor } from "./SidePanel";
import { RankIcon } from "./statIcons";
import "./rest.css";
import "./sack.css";
import "./shop.css";

/**
 * A merchant or a companion, on the bonfire's panel: the greeting over Talk, Shop or Take along, Leave. Shop opens the
 * goods laid out as the sack is, after Dark Souls 1's shop: the goods a list with their prices, the picked good told out
 * beside it, and under that the barter's sum, the gold held, the price and the gold after.
 */
export function Shop({ menu, api }: { menu: MenuView; api: RefObject<AtlasApi | null> }) {
  const bought = useBought(menu);
  const cursor = useCursor(menu.pick, menu.shop);
  const listRef = useRef<HTMLUListElement>(null);
  useEffect(() => {
    listRef.current?.querySelector(".picked")?.scrollIntoView({ block: "nearest" });
  }, [menu.pick, menu.shop]);
  const rows = menu.options.map((o, i) => ({ ...o, i }));
  const goods = rows.filter((o) => o.icon);
  const choices = rows.filter((o) => !o.icon);
  const pick = menu.options[menu.pick];
  const cost = Number(pick?.note);
  const after = menu.sell ? menu.gold + cost : Math.abs(menu.gold - cost);
  const hover = (i: number) => api.current?.hover(i);
  const choose = (i: number) => api.current?.choose(i);
  return (
    <div className="sideDock">
      <SidePanel
        kicker={menu.sell ? "Sell" : menu.shop ? "Purchase" : menu.role}
        name={menu.name}
        sub={
          menu.standing &&
          !menu.sell && (
            <span className="shopStanding">
              <RankIcon rank={menu.standing.rank} size={16} />
              {menu.standing.text}
            </span>
          )
        }
        badge={
          <span className="shopPurse" aria-label={`${menu.gold} gold held`}>
            <img src={packUrl("ui/icon_gold.png")} alt="" width={18} height={18} />
            {menu.gold}
          </span>
        }
        options={menu.shop ? [] : choices}
        pick={menu.pick}
        onPick={hover}
        onChoose={choose}
        cursor={cursor}
        compact={!menu.shop}
        className={`bonfirePanel shop${menu.shop ? " goods" : ""}`}
        foot={<KeyHints className="panelKeys" keys={`W/S pick   E ${pick?.icon ? (menu.sell ? "sell" : "buy") : "select"}   Q back`} />}
      >
        {!menu.shop && <p className="panelNote">&ldquo;{menu.greet}&rdquo;</p>}

        {menu.shop && (
          <div className="shopBody">
            <section className="shopSheet" aria-label={menu.sell ? "Your goods" : "Wares"}>
              <ul ref={listRef} className="shopGoods">
                {goods.map((o) => (
                  <li key={o.label}>
                    <button
                      type="button"
                      role="menuitem"
                      aria-label={`${o.label}, ${o.sold ? "sold" : `${o.note} gold`}`}
                      className={`shopRow${o.i === menu.pick ? " picked" : ""}${o.sold ? " sold" : ""}${o.afford === false && !o.sold ? " short" : ""}${o.label === bought ? " bought" : ""}`}
                      onMouseEnter={() => hover(o.i)}
                      onClick={() => choose(o.i)}
                    >
                      <span className="shopIcon">
                        <ItemIcon icon={o.icon!} size={56} />
                      </span>
                      <b>{o.label}</b>
                      {o.gives && <small>{o.gives}</small>}
                      <span className="shopPrice">{o.sold ? "Sold" : o.note}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            <div className="shopSide">
              {/* Every good's telling in one cell, the picked one shown, so the cell is as tall as the tallest and the
                  shop keeps still as the pick moves. */}
              <section className="shopSheet shopTell" aria-live="polite">
                {goods.map((o) => (
                  <div key={o.label} className={o.i === menu.pick ? "shown" : undefined} aria-hidden={o.i !== menu.pick}>
                    <Tell o={o} />
                  </div>
                ))}
                <div className={pick?.icon ? undefined : "shown"} aria-hidden={!!pick?.icon}>
                  <p className="shopAbout">Back to the talk.</p>
                </div>
              </section>

              <section className="shopSheet">
                <dl className="shopLedger">
                  <div>
                    <dt>Gold held</dt>
                    <dd>{menu.gold}</dd>
                  </div>
                  <div>
                    <dt>{menu.sell ? "Offer" : "Price"}</dt>
                    <dd>{pick?.sold || Number.isNaN(cost) ? "-" : cost}</dd>
                  </div>
                  <div className={pick?.afford === false && !pick.sold ? "short" : undefined}>
                    <dt>{pick?.afford === false && !pick.sold ? "Gold short" : "Gold after"}</dt>
                    <dd>{pick?.sold || Number.isNaN(cost) ? menu.gold : after}</dd>
                  </div>
                </dl>
              </section>

              {choices.map((o) => (
                <button
                  key={o.label}
                  type="button"
                  role="menuitem"
                  className={`shopRow shopBack${o.i === menu.pick ? " picked" : ""}`}
                  onMouseEnter={() => hover(o.i)}
                  onClick={() => choose(o.i)}
                >
                  <b>{o.label}</b>
                </button>
              ))}
            </div>
          </div>
        )}
      </SidePanel>
    </div>
  );
}

/** The good last turned Sold while the goods were open, to flash its slot once. */
function useBought(menu: MenuView): string | null {
  const seen = useRef<Set<string> | null>(null);
  const [bought, setBought] = useState<string | null>(null);
  useEffect(() => {
    if (!menu.shop) {
      seen.current = null;
      return;
    }
    const sold = new Set(menu.options.filter((o) => o.sold).map((o) => o.label));
    const fresh = seen.current && [...sold].find((l) => !seen.current!.has(l));
    seen.current = sold;
    if (fresh) setBought(fresh);
  }, [menu]);
  return bought;
}

/** A good told out: its name, its telling, what it changes, and whether it is held. */
function Tell({ o }: { o: MenuView["options"][number] }) {
  return (
    <>
      <span className="shopTellName">{o.label}</span>
      {o.about && <p className="shopAbout">{o.about}</p>}
      <h3 className="panelHeading">Effect</h3>
      <dl className="shopStats">
        {o.change?.length
          ? o.change.map((c) => (
              <div key={c.label}>
                <dt>{c.label}</dt>
                <dd>
                  {c.now}
                  {c.after !== undefined && c.after !== c.now && (
                    <span className={c.better ? "better" : "worse"}>
                      <i role="img" aria-label="to" />
                      {c.after}
                    </span>
                  )}
                </dd>
              </div>
            ))
          : o.gives && (
              <div>
                <dt>Gives</dt>
                <dd>{o.gives}</dd>
              </div>
            )}
        <div>
          <dt>Held</dt>
          <dd>{o.held ?? (o.sold ? "1 / 1" : "0 / 1")}</dd>
        </div>
      </dl>
    </>
  );
}
