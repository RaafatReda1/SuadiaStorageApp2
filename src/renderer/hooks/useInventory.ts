import { useCallback, useEffect, useState } from 'react';
import type {
  BoardWithStock,
  Category,
  Client,
  ColorSurface,
  Supplier,
} from '../../shared/types/inventory';

export function useInventory(enabled: boolean, reloadKey: number) {
  const [boards, setBoards] = useState<BoardWithStock[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [colors, setColors] = useState<ColorSurface[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(false);

  const reload = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    try {
      const [b, cat, col, sup, cli] = await Promise.all([
        window.sdnApi.inventory.listBoards(),
        window.sdnApi.inventory.listCategories(),
        window.sdnApi.inventory.listColors(),
        window.sdnApi.inventory.listSuppliers(),
        window.sdnApi.inventory.listClients(),
      ]);
      setBoards(
        b.map((item) => ({
          ...item,
          variants: Array.isArray(item.variants) ? item.variants : [],
          partialPieces: Array.isArray(item.partialPieces) ? item.partialPieces : [],
        })),
      );
      setCategories(cat);
      setColors(col);
      setSuppliers(sup);
      setClients(cli);
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    void reload();
  }, [reload, reloadKey]);

  return { boards, categories, colors, suppliers, clients, loading, reload };
}
