import { soundFx } from '../engine/audio';
import { CAMPUS_MAP, getRoomDefinition } from '../engine/campusPhysics';
import {
  getHallwayRumorKey,
  getMaxConsumables,
  isInstantConsumable,
} from '../engine/economy';
import type { SeasonId } from '../engine/environments';
import { hasUsedRoomOption } from '../engine/gameState';
import { translate } from '../engine/i18n';
import { getRoomActionsForRoom } from '../engine/schedule';
import type {
  ConsumableItemId,
  Language,
  RoomId,
  RunState,
  ShopItemId,
  VendorId,
} from '../engine/types';
import { AssetIcon } from './AssetIcon';
import { GameArtIcon } from './GameArt';
import { EnvironmentStage } from './EnvironmentStage';
import { ShopView } from './ShopView';
import styles from './RoomView.module.css';

interface RoomViewProps {
  run: RunState;
  language: Language;
  season: SeasonId;
  onExitRoom: () => void;
  onCloseVendor: () => void;
  onBuyVendorItem: (itemId: ShopItemId, vendor: VendorId) => void;
  onSwapLockerItem: (direction: 'to_belt' | 'to_locker', itemId: ConsumableItemId) => void;
  onUseConsumable: (itemId: ConsumableItemId) => void;
  onTriggerRoomHotspot: (actionId: string) => void;
  onOpenRecessHustle: () => void;
  onOpenShadyDealer: () => void;
}

export function RoomView({
  run,
  language,
  season,
  onExitRoom,
  onCloseVendor,
  onBuyVendorItem,
  onSwapLockerItem,
  onUseConsumable,
  onTriggerRoomHotspot,
  onOpenRecessHustle,
  onOpenShadyDealer,
}: RoomViewProps) {
  const campus = run.gradeState.campus;
  const activeVendor = campus.activeVendor;
  const roomId: RoomId = campus.activeRoomId ?? 'hallway_lockers';
  const roomDef = getRoomDefinition(roomId);

  if (activeVendor === 'kiosk' || activeVendor === 'shady') {
    return (
      <div className={styles.wrap}>
        <EnvironmentStage
          environment={activeVendor === 'shady' ? 'recess_yard' : 'kiosk_shop'}
          season={season}
          playerMood={run.gradeState.lastShopFeedback?.confiscated ? 'busted' : 'happy'}
          character={run.character}
          ownedGear={run.ownedGear}
          confrontation={activeVendor === 'shady' ? { npc: 'shady', mood: 'sneaky' } : undefined}
          compact
        />
        <ShopView
          run={run}
          language={language}
          vendor={activeVendor}
          onBuy={onBuyVendorItem}
          onExit={activeVendor === 'shady' ? onCloseVendor : onExitRoom}
        />
      </div>
    );
  }

  const actions = getRoomActionsForRoom(roomId, run.grade, campus.period);
  const outcome = campus.lastRoomActionOutcome;
  const maxBelt = getMaxConsumables(run.ownedGear);
  const roomUsed = hasUsedRoomOption(run, roomId);
  const hustlePicked = Boolean(
    run.gradeState.hustledThisGrade || run.gradeState.lastHustleOutcome
  );
  const hustleLockedOut = !hustlePicked && roomUsed;
  const shadyPickedInRecess = Boolean(campus.shadyUsedInRecessThisGrade);
  const shadyLockedOut = !shadyPickedInRecess && roomUsed;

  const scheduledHere = campus.scheduledClasses.filter(
    (c) => c.roomId === roomId && !c.completed
  );

  const shadyInYard =
    roomId === 'recess_yard' &&
    campus.shadySpawnSpotId &&
    CAMPUS_MAP.shadySpots.find((s) => s.id === campus.shadySpawnSpotId)?.areaHintRoom ===
      'recess_yard';

  const formatDelta = (n: number) => (n > 0 ? `+${n}` : `${n}`);

  return (
    <div className={styles.wrap}>
      <EnvironmentStage
        environment={roomId}
        season={season}
        playerMood={outcome?.busted ? 'busted' : 'focus'}
        character={run.character}
        ownedGear={run.ownedGear}
        confrontation={
          roomId === 'principals_office'
            ? { npc: 'principal', mood: outcome?.busted ? 'angry' : 'neutral' }
            : undefined
        }
        compact
      />

      <div className={`card card-rise ${styles.headerCard}`}>
        <div className={styles.headerLeft}>
          <AssetIcon id={roomDef?.assetId ?? 'room_lockers'} size="sm" />
          <div>
            <h2 className={styles.headerTitle}>
              {translate(language, `rooms.${roomId}.name`)}
            </h2>
            <p className={styles.headerSub}>
              {translate(language, `rooms.${roomId}.desc`)}
            </p>
          </div>
        </div>
        <button
          type="button"
          className={`btn-primary ${styles.exitBtn}`}
          onClick={() => {
            soundFx.click();
            onExitRoom();
          }}
        >
          {translate(language, 'ui.exitRoomBtn')}
        </button>
      </div>

      {outcome && outcome.roomId === roomId && (
        <div
          key={`${outcome.actionId}-${outcome.busted}-${outcome.creditsDelta}-${outcome.staminaDelta}`}
          className={`card ${styles.outcomeCard} ${
            outcome.busted ? `${styles.outcomeNeg} shake-x` : `${styles.outcomePos} pop-in`
          }`}
        >
          <p className={styles.outcomeTitle}>
            {outcome.busted
              ? translate(language, `roomActions.${outcome.actionId}.bust`)
              : translate(language, `roomActions.${outcome.actionId}.success`)}
          </p>
          <div className={styles.deltas}>
            {outcome.teacherRepDelta !== 0 && (
              <span className={styles.deltaPill}>
                {translate(language, 'ui.deltaTeacher', {
                  delta: formatDelta(outcome.teacherRepDelta),
                })}
              </span>
            )}
            {outcome.classRepDelta !== 0 && (
              <span className={styles.deltaPill}>
                {translate(language, 'ui.deltaClass', {
                  delta: formatDelta(outcome.classRepDelta),
                })}
              </span>
            )}
            {outcome.behaviorDelta !== 0 && (
              <span className={styles.deltaPill}>
                {translate(language, 'ui.deltaBehavior', {
                  delta: formatDelta(outcome.behaviorDelta),
                })}
              </span>
            )}
            {outcome.creditsDelta !== 0 && (
              <span className={styles.deltaPill}>
                {translate(language, 'ui.deltaCredits', {
                  delta: formatDelta(outcome.creditsDelta),
                })}
              </span>
            )}
            {outcome.staminaDelta > 0 && (
              <span className={styles.deltaPill}>
                <GameArtIcon id="subject_pe_t1" className="game-art-inline" /> +{outcome.staminaDelta}%
              </span>
            )}
          </div>
        </div>
      )}

      {roomId === 'cafeteria' && campus.ateLunch && (
        <div className={`card ${styles.outcomeCard} ${styles.outcomePos}`}>
          <p className={styles.outcomeTitle}>
            <GameArtIcon id="lunch_tray" className="game-art-inline" /> {translate(language, 'ui.lunchWellFed')}
          </p>
        </div>
      )}

      {roomId === 'recess_yard' && (
        <div className={styles.actionList}>
          <button
            type="button"
            disabled={hustlePicked || hustleLockedOut}
            className={`${styles.actionBtn} ${
              hustlePicked || hustleLockedOut ? '' : styles.actionBtnHighlight
            }`}
            onClick={() => {
              soundFx.click();
              onOpenRecessHustle();
            }}
          >
            <div className={styles.actionMeta}>
              <span className={styles.actionTitle}>
                <GameArtIcon id="handshake_icon" className="game-art-inline" /> {translate(language, 'ui.recessBikeRacksBtn')}
              </span>
              <span className={styles.actionDesc}>
                {translate(language, 'ui.recessSubtitle')}
              </span>
            </div>
            <span className={styles.costBadge}>
              {hustlePicked ? (
                '✓'
              ) : hustleLockedOut ? (
                <GameArtIcon id="lock_icon" className="game-art-inline" />
              ) : (
                '➜'
              )}
            </span>
          </button>

          {shadyInYard && (
            <button
              type="button"
              disabled={shadyPickedInRecess || shadyLockedOut}
              className={styles.actionBtn}
              onClick={() => {
                soundFx.tap();
                onOpenShadyDealer();
              }}
            >
              <div className={styles.actionMeta}>
                <span className={styles.actionTitle}>
                  <GameArtIcon id="shady_dealer" className="game-art-inline" /> {translate(language, 'vendors.shady.title')}
                </span>
                <span className={styles.actionDesc}>
                  {translate(language, 'vendors.shady.yardHint')}
                </span>
              </div>
              <span className={styles.costBadge}>
                {shadyPickedInRecess ? (
                  '✓'
                ) : shadyLockedOut ? (
                  <GameArtIcon id="lock_icon" className="game-art-inline" />
                ) : (
                  '➜'
                )}
              </span>
            </button>
          )}
        </div>
      )}

      {roomId === 'hallway_lockers' && (
        <>
          <div className={`card ${styles.sectionCard}`}>
            <h3 className={styles.sectionTitle}>
              {translate(language, 'ui.consumableBelt', {
                count: run.consumables.length,
                max: maxBelt,
              })}
            </h3>
            {run.consumables.length === 0 ? (
              <p className={styles.emptyHint}>{translate(language, 'ui.noConsumables')}</p>
            ) : (
              <div className={styles.chipRow}>
                {run.consumables.map((cid, idx) => (
                  <button
                    key={`belt-${cid}-${idx}`}
                    type="button"
                    className={styles.chipBtn}
                    onClick={() => {
                      soundFx.click();
                      if (isInstantConsumable(cid)) onUseConsumable(cid);
                      else onSwapLockerItem('to_locker', cid);
                    }}
                  >
                    <AssetIcon id={cid} size="sm" />
                    <span>{translate(language, `items.${cid}.name`)}</span>
                    <span>
                      {isInstantConsumable(cid) ? (
                        '✨'
                      ) : (
                        <>
                          ➜ <GameArtIcon id="room_lockers" className="game-art-inline" />
                        </>
                      )}
                    </span>
                  </button>
                ))}
              </div>
            )}

            <h3 className={styles.sectionTitle} style={{ marginTop: 4 }}>
              <GameArtIcon id="room_lockers" className="game-art-inline" /> {translate(language, 'ui.lockerStorageTitle', { count: run.lockerConsumables.length })}
            </h3>
            {run.lockerConsumables.length === 0 ? (
              <p className={styles.emptyHint}>{translate(language, 'ui.lockerEmpty')}</p>
            ) : (
              <div className={styles.chipRow}>
                {run.lockerConsumables.map((cid, idx) => (
                  <button
                    key={`locker-${cid}-${idx}`}
                    type="button"
                    className={styles.chipBtn}
                    disabled={run.consumables.length >= maxBelt}
                    onClick={() => {
                      soundFx.click();
                      onSwapLockerItem('to_belt', cid);
                    }}
                  >
                    <AssetIcon id={cid} size="sm" />
                    <span>{translate(language, `items.${cid}.name`)}</span>
                    <span>
                      ➜ <GameArtIcon id="phase_alakoulu" className="game-art-inline" />
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className={`card ${styles.sectionCard}`}>
            <div className={styles.rumorBox}>
              <GameArtIcon id="chat_icon" className="game-art-inline" /> {translate(language, getHallwayRumorKey(run))}
            </div>
            {run.gradeState.dareId && (
              <div className={styles.rumorBox}>
                <GameArtIcon id="target_icon" className="game-art-inline" /> {translate(language, `dares.${run.gradeState.dareId}`)}
              </div>
            )}
          </div>
        </>
      )}

      {scheduledHere.length > 0 && (
        <div className={`card ${styles.sectionCard}`}>
          <h3 className={styles.sectionTitle}>{translate(language, 'ui.upcomingClassesHere')}</h3>
          <div className={styles.chipRow}>
            {scheduledHere.map((cls) => (
              <span key={cls.slotIndex} className={styles.chipBtn}>
                {cls.slotIndex + 1}. {translate(language, `subjects.${cls.subject}.name`)}
                {cls.mutator && cls.mutatorRevealed
                  ? ` (${translate(language, `mutators.${cls.mutator}.title`)})`
                  : ''}
              </span>
            ))}
          </div>
        </div>
      )}

      {actions.length > 0 && (
        <div className={styles.actionList}>
          {actions.map((act, idx) => {
            const done = act.oncePerGrade && campus.triggeredActionIds.includes(act.id);
            const lockedOut = !done && roomUsed;
            return (
              <button
                key={act.id}
                type="button"
                disabled={done || lockedOut}
                className={`${styles.actionBtn} card-rise`}
                style={{ animationDelay: `${45 + idx * 45}ms` }}
                onClick={() => {
                  soundFx.click();
                  onTriggerRoomHotspot(act.id);
                }}
              >
                <div className={styles.actionMeta}>
                  <span className={styles.actionTitle}>
                    {translate(language, `roomActions.${act.id}.title`)}
                  </span>
                  <span className={styles.actionDesc}>
                    {translate(language, `roomActions.${act.id}.desc`)}
                  </span>
                </div>
                <span className={styles.costBadge}>
                  {done ? (
                    '✓'
                  ) : lockedOut ? (
                    <GameArtIcon id="lock_icon" className="game-art-inline" />
                  ) : act.timeCostSec > 0 ? (
                    <>
                      <GameArtIcon id="item_stopwatch" className="game-art-inline" /> {act.timeCostSec}s
                    </>
                  ) : act.requiresStealth ? (
                    <GameArtIcon id="eye_icon" className="game-art-inline" />
                  ) : (
                    '➜'
                  )}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
