"use client";

import { Card, Screen } from "@/components/ui";
import { getDb, type ProductRecord } from "@/lib/db";
import { useI18n } from "@/lib/i18n/context";
import Link from "next/link";
import { useEffect, useState } from "react";

export function ProductList() {
  const { t } = useI18n();
  const [products, setProducts] = useState<ProductRecord[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    getDb()
      .products.orderBy("addedAt")
      .reverse()
      .toArray()
      .then(setProducts)
      .catch(() => setFailed(true));
  }, []);

  return (
    <Screen>
      <div className="flex items-end justify-between gap-3">
        <h1 className="font-serif text-[1.7rem] font-medium">{t("products")}</h1>
        <Link href="/products/add" className="mb-1 text-sm text-sage-deep">
          {t("addProduct")}
        </Link>
      </div>
      <p className="mt-2 text-sm text-muted">{t("productsOnDevice")}</p>
      {failed ? <p className="mt-4 text-sm text-muted">{t("storageError")}</p> : null}
      {products && products.length === 0 ? (
        <p className="mt-6 text-[15px] leading-6">{t("productsEmpty")}</p>
      ) : null}
      <div className="mt-5 flex flex-col gap-3">
        {products?.map((product) => (
          <Link key={product.id} href={`/products/${product.id}`}>
            <Card>
              <p className="text-[10px] tracking-[0.12em] text-rose-deep uppercase">{t("toConfirm")}</p>
              <h2 className="mt-1 font-serif text-lg">{product.name}</h2>
              {product.brand ? <p className="text-sm text-muted">{product.brand}</p> : null}
            </Card>
          </Link>
        ))}
      </div>
    </Screen>
  );
}
