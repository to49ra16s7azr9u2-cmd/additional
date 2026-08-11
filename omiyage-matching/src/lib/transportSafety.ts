import type { Souvenir, TransportMethod, TransportSafetyResult, SafetyWarning } from "@/types";

/**
 * 持ち運び方法に応じた安全判定ロジック。
 *
 * - flight_carryon（国際線・手荷物のみ）:
 *     100ml超が疑われる液体物・ペースト状の商品を自動除外 (excluded: true)。
 * - flight_checked（預け荷物OK）:
 *     割れ物には注意アイコン（warn）を表示するが除外はしない。
 * - train_or_car（新幹線・車）:
 *     常温以外（冷蔵・冷凍）や賞味期限が短い商品に注意喚起する。
 */
export function filterByTransportSafety(
  souvenirs: Souvenir[],
  transportMethod: TransportMethod | null
): TransportSafetyResult[] {
  if (!transportMethod) {
    return souvenirs.map((souvenir) => ({ souvenir, excluded: false, warnings: [] }));
  }

  return souvenirs.map((souvenir) => evaluateSouvenirSafety(souvenir, transportMethod));
}

function evaluateSouvenirSafety(
  souvenir: Souvenir,
  transportMethod: TransportMethod
): TransportSafetyResult {
  const warnings: SafetyWarning[] = [];
  let excluded = false;

  switch (transportMethod) {
    case "flight_carryon": {
      if (souvenir.is_liquid) {
        excluded = true;
        warnings.push({
          level: "block",
          code: "LIQUID_OVER_100ML",
          message:
            "液体・ペースト状の商品は国際線の機内持ち込みでは100mlを超えると没収される可能性が高いため、除外しています。",
        });
      }
      break;
    }

    case "flight_checked": {
      if (souvenir.is_fragile) {
        warnings.push({
          level: "warn",
          code: "FRAGILE_CHECKED_BAGGAGE",
          message: "割れ物です。預け荷物での破損リスクがあるため、緩衝材での梱包をおすすめします。",
        });
      }
      break;
    }

    case "train_or_car": {
      if (souvenir.temperature_zone !== "room_temp") {
        warnings.push({
          level: "warn",
          code: "TEMPERATURE_SENSITIVE",
          message:
            souvenir.temperature_zone === "chilled"
              ? "要冷蔵の商品です。移動時間が長い場合は保冷バッグの利用をおすすめします。"
              : "要冷凍の商品です。移動時間が長い場合は溶けるリスクがあります。",
        });
      }
      if (souvenir.shelf_life_days !== null && souvenir.shelf_life_days <= 2) {
        warnings.push({
          level: "info",
          code: "SHORT_SHELF_LIFE",
          message: `賞味期限の目安が${souvenir.shelf_life_days}日と短いため、渡すタイミングにご注意ください。`,
        });
      }
      break;
    }
  }

  return { souvenir, excluded, warnings };
}
