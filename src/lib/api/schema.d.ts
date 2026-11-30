// Dibuat oleh "npm run gen:api". Jangan diubah manual.
export interface paths {
    "/api/v1/audit-logs": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Jejak audit, terbaru dulu */
        get: {
            parameters: {
                query?: {
                    /** @description Jenis entitas */
                    entity_type?: string;
                    /** @description ID entitas */
                    entity_id?: string;
                    /** @description Cursor */
                    cursor?: string;
                    /** @description 1-100 */
                    limit?: number;
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["reporting.AuditEntry"][];
                            meta?: components["schemas"]["httpx.Meta"];
                        };
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/change-password": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Ganti password sendiri
         * @description Sesi lain milik pengguna ini dicabut; sesi yang dipakai tetap berlaku.
         */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            /** @description Password lama dan baru */
            requestBody: {
                content: {
                    "application/json": components["schemas"]["auth.ChangePasswordRequest"];
                };
            };
            responses: {
                /** @description No Content */
                204: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content?: never;
                };
                /** @description Unprocessable Entity */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "*/*": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
                /** @description Too Many Requests */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "*/*": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/login": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Masuk dan buat sesi */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            /** @description Kredensial */
            requestBody: {
                content: {
                    "application/json": components["schemas"]["auth.LoginRequest"];
                };
            };
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["auth.SessionResponse"];
                        };
                    };
                };
                /** @description Unauthorized */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
                /** @description Too Many Requests */
                429: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/logout": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Cabut sesi */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description No Content */
                204: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content?: never;
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Pengguna, izin dan token CSRF sesi ini */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["auth.SessionResponse"];
                        };
                    };
                };
                /** @description Unauthorized */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/barcodes/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Aktifkan atau nonaktifkan barcode */
        patch: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    /** @description ID barcode */
                    id: string;
                };
                cookie?: never;
            };
            /** @description Status */
            requestBody: {
                content: {
                    "application/json": components["schemas"]["catalog.PatchBarcodeRequest"];
                };
            };
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["catalog.Barcode"];
                        };
                    };
                };
                /** @description Not Found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/api/v1/brands": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Daftar merek */
        get: {
            parameters: {
                query?: {
                    /** @description Cursor */
                    cursor?: string;
                    /** @description 1-100 */
                    limit?: number;
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["catalog.Brand"][];
                            meta?: components["schemas"]["httpx.Meta"];
                        };
                    };
                };
            };
        };
        put?: never;
        /** Tambah merek */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            /** @description Merek */
            requestBody: {
                content: {
                    "application/json": components["schemas"]["catalog.BrandRequest"];
                };
            };
            responses: {
                /** @description Created */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["catalog.Brand"];
                        };
                    };
                };
                /** @description Conflict */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/brands/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Ubah merek */
        patch: {
            parameters: {
                query?: never;
                header: {
                    /** @description Versi */
                    "If-Match": string;
                };
                path: {
                    /** @description ID */
                    id: string;
                };
                cookie?: never;
            };
            /** @description Perubahan */
            requestBody: {
                content: {
                    "application/json": components["schemas"]["catalog.BrandRequest"];
                };
            };
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["catalog.Brand"];
                        };
                    };
                };
                /** @description Precondition Failed */
                412: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/api/v1/cash-entries": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Catatan kas manual satu shift, urut waktu */
        get: {
            parameters: {
                query: {
                    /** @description Shift */
                    cashier_session_id: string;
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["cashier.Entry"][];
                        };
                    };
                };
                /** @description Not Found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        put?: never;
        /** Catat kas masuk atau keluar pada shift terbuka */
        post: {
            parameters: {
                query?: never;
                header: {
                    /** @description Key */
                    "Idempotency-Key": string;
                };
                path?: never;
                cookie?: never;
            };
            /** @description kind: EXPENSE, BANK_DEPOSIT, OWNER_DRAW, CAPITAL_IN */
            requestBody: {
                content: {
                    "application/json": components["schemas"]["cashier.EntryRequest"];
                };
            };
            responses: {
                /** @description Created */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["cashier.Entry"];
                        };
                    };
                };
                /** @description Conflict */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
                /** @description Unprocessable Entity */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/cash-entries/{id}/reverse": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Batalkan catatan kas dengan catatan pembalik
         * @description Sekali saja, dan hanya selama shiftnya masih terbuka.
         */
        post: {
            parameters: {
                query?: never;
                header: {
                    /** @description Key */
                    "Idempotency-Key": string;
                };
                path: {
                    /** @description ID catatan */
                    id: string;
                };
                cookie?: never;
            };
            /** @description Alasan */
            requestBody: {
                content: {
                    "application/json": components["schemas"]["cashier.ReverseRequest"];
                };
            };
            responses: {
                /** @description Created */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["cashier.Entry"];
                        };
                    };
                };
                /** @description Conflict */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/cashier/sessions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Buka shift */
        post: {
            parameters: {
                query?: never;
                header: {
                    /** @description Key */
                    "Idempotency-Key": string;
                };
                path?: never;
                cookie?: never;
            };
            /** @description Modal awal */
            requestBody: {
                content: {
                    "application/json": components["schemas"]["cashier.OpenRequest"];
                };
            };
            responses: {
                /** @description Created */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["cashier.View"];
                        };
                    };
                };
                /** @description Conflict */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/cashier/sessions/current": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Shift terbuka milik sendiri, atau null */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["cashier.View"];
                        };
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/cashier/sessions/open": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Shift yang sedang terbuka, untuk memilih laci */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["cashier.OpenShift"][];
                        };
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/cashier/sessions/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Detail shift (milik sendiri, atau dengan izin tutup darurat) */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    /** @description ID shift */
                    id: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["cashier.View"];
                        };
                    };
                };
                /** @description Not Found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/cashier/sessions/{id}/close": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Tutup shift
         * @description Catatan wajib bila ada selisih atau saat menutup shift orang lain. Tidak bisa dibuka lagi.
         */
        post: {
            parameters: {
                query?: never;
                header: {
                    /** @description Key */
                    "Idempotency-Key": string;
                };
                path: {
                    /** @description ID shift */
                    id: string;
                };
                cookie?: never;
            };
            /** @description Kas aktual */
            requestBody: {
                content: {
                    "application/json": components["schemas"]["cashier.CloseRequest"];
                };
            };
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["cashier.View"];
                        };
                    };
                };
                /** @description Conflict */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
                /** @description Unprocessable Entity */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/categories": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Daftar kategori */
        get: {
            parameters: {
                query?: {
                    /** @description Cursor */
                    cursor?: string;
                    /** @description 1-100 */
                    limit?: number;
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["catalog.Category"][];
                            meta?: components["schemas"]["httpx.Meta"];
                        };
                    };
                };
            };
        };
        put?: never;
        /** Tambah kategori */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            /** @description Kategori */
            requestBody: {
                content: {
                    "application/json": components["schemas"]["catalog.CategoryRequest"];
                };
            };
            responses: {
                /** @description Created */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["catalog.Category"];
                        };
                    };
                };
                /** @description Conflict */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/categories/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /**
         * Ubah kategori
         * @description Mengubah klasifikasi butuh compliance.write.
         */
        patch: {
            parameters: {
                query?: never;
                header: {
                    /** @description Versi */
                    "If-Match": string;
                };
                path: {
                    /** @description ID */
                    id: string;
                };
                cookie?: never;
            };
            /** @description Perubahan */
            requestBody: {
                content: {
                    "application/json": components["schemas"]["catalog.CategoryRequest"];
                };
            };
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["catalog.Category"];
                        };
                    };
                };
                /** @description Forbidden */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
                /** @description Precondition Failed */
                412: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/api/v1/inventory": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Saldo stok */
        get: {
            parameters: {
                query?: {
                    /** @description Nama atau SKU */
                    search?: string;
                    /** @description Hanya di bawah atau sama dengan minimum */
                    low_stock?: boolean;
                    /** @description Batasi ke produk tertentu (maks 100) */
                    product_id?: string[];
                    /** @description Cursor */
                    cursor?: string;
                    /** @description 1-100 */
                    limit?: number;
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["inventory.Balance"][];
                            meta?: components["schemas"]["httpx.Meta"];
                        };
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/inventory/adjustments": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Koreksi stok
         * @description IN wajib nilai perolehan; OUT memakai HPP rata-rata.
         */
        post: {
            parameters: {
                query?: never;
                header: {
                    /** @description Key */
                    "Idempotency-Key": string;
                };
                path?: never;
                cookie?: never;
            };
            /** @description Koreksi */
            requestBody: {
                content: {
                    "application/json": components["schemas"]["inventory.AdjustmentRequest"];
                };
            };
            responses: {
                /** @description Created */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["inventory.Operation"];
                        };
                    };
                };
                /** @description Conflict */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/inventory/openings": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Stok awal
         * @description Hanya untuk produk yang belum punya mutasi.
         */
        post: {
            parameters: {
                query?: never;
                header: {
                    /** @description Key */
                    "Idempotency-Key": string;
                };
                path?: never;
                cookie?: never;
            };
            /** @description Stok awal */
            requestBody: {
                content: {
                    "application/json": components["schemas"]["inventory.OpeningRequest"];
                };
            };
            responses: {
                /** @description Created */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["inventory.Operation"];
                        };
                    };
                };
                /** @description Conflict */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/inventory/unpacks": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Buka kemasan
         * @description Langkah dijalankan berurutan. Tidak ada pengemasan ulang.
         */
        post: {
            parameters: {
                query?: never;
                header: {
                    /** @description Key */
                    "Idempotency-Key": string;
                };
                path?: never;
                cookie?: never;
            };
            /** @description Langkah */
            requestBody: {
                content: {
                    "application/json": components["schemas"]["inventory.UnpackRequest"];
                };
            };
            responses: {
                /** @description Created */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["inventory.Operation"];
                        };
                    };
                };
                /** @description Unprocessable Entity */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/inventory/{productId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Saldo dan kemasan fisik satu produk */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    /** @description ID produk */
                    productId: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["inventory.Balance"];
                        };
                    };
                };
                /** @description Not Found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/inventory/{productId}/movements": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Kartu stok, terbaru dulu */
        get: {
            parameters: {
                query?: {
                    /** @description Cursor */
                    cursor?: string;
                    /** @description 1-100 */
                    limit?: number;
                };
                header?: never;
                path: {
                    /** @description ID produk */
                    productId: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["inventory.MovementView"][];
                            meta?: components["schemas"]["httpx.Meta"];
                        };
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/products": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Cari dan daftar produk */
        get: {
            parameters: {
                query?: {
                    /** @description Nama atau SKU (mengandung), atau barcode persis */
                    search?: string;
                    /** @description Kategori */
                    category_id?: string;
                    /** @description Merek */
                    brand_id?: string;
                    /** @description Hanya yang bisa dijual */
                    sellable?: boolean;
                    /** @description Cursor */
                    cursor?: string;
                    /** @description 1-100 */
                    limit?: number;
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["catalog.Product"][];
                            meta?: components["schemas"]["httpx.Meta"];
                        };
                    };
                };
            };
        };
        put?: never;
        /**
         * Buat produk beserta unit, kemasan, harga dan barcode
         * @description selling_price_rp diabaikan tanpa pricing.write; restricted_packaging_code diabaikan tanpa compliance.write.
         */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            /** @description Produk */
            requestBody: {
                content: {
                    "application/json": components["schemas"]["catalog.CreateProductRequest"];
                };
            };
            responses: {
                /** @description Created */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["catalog.Product"];
                        };
                    };
                };
                /** @description Conflict */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
                /** @description Unprocessable Entity */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/products/import": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Impor produk dan stok awal
         * @description Semua atau tidak sama sekali. SKU yang sudah ada ditolak, jadi pengiriman ulang tidak menggandakan.
         */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: components["requestBodies"]["postApiV1ProductsImport"];
            responses: {
                /** @description Created */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["importer.Report"];
                        };
                    };
                };
                /** @description Conflict */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
                /** @description Unprocessable Entity */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/products/import/check": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Periksa berkas impor tanpa menyimpan apa pun */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: components["requestBodies"]["postApiV1ProductsImport"];
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["importer.Report"];
                        };
                    };
                };
                /** @description Unprocessable Entity */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/products/import/template": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Template Excel impor produk */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": string;
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/products/lookup": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Temukan produk dan unit dari barcode */
        get: {
            parameters: {
                query: {
                    /** @description Barcode */
                    barcode: string;
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["catalog.LookupResponse"];
                        };
                    };
                };
                /** @description Not Found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/products/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Detail produk */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    /** @description ID */
                    id: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["catalog.Product"];
                        };
                    };
                };
                /** @description Not Found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /**
         * Ubah metadata produk
         * @description Pindah kategori yang mengubah klasifikasi butuh compliance.write. SKU terkunci setelah ada mutasi stok.
         */
        patch: {
            parameters: {
                query?: never;
                header: {
                    /** @description Versi produk */
                    "If-Match": string;
                };
                path: {
                    /** @description ID */
                    id: string;
                };
                cookie?: never;
            };
            /** @description Perubahan */
            requestBody: {
                content: {
                    "application/json": components["schemas"]["catalog.PatchProductRequest"];
                };
            };
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["catalog.Product"];
                        };
                    };
                };
                /** @description Forbidden */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
                /** @description Precondition Failed */
                412: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/api/v1/products/{id}/unit-configuration": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /**
         * Ganti konfigurasi unit dan kemasan
         * @description Setelah ada mutasi stok hanya flag yang boleh berubah. Harga unit lama tidak diubah di sini.
         */
        put: {
            parameters: {
                query?: never;
                header: {
                    /** @description Versi produk */
                    "If-Match": string;
                };
                path: {
                    /** @description ID */
                    id: string;
                };
                cookie?: never;
            };
            /** @description Konfigurasi */
            requestBody: {
                content: {
                    "application/json": components["schemas"]["catalog.UnitConfigurationRequest"];
                };
            };
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["catalog.Product"];
                        };
                    };
                };
                /** @description Conflict */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/products/{id}/units/{unitId}/barcodes": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Tambah barcode ke satu unit */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    /** @description ID produk */
                    id: string;
                    /** @description ID product_unit */
                    unitId: string;
                };
                cookie?: never;
            };
            /** @description Barcode */
            requestBody: {
                content: {
                    "application/json": components["schemas"]["catalog.AddBarcodeRequest"];
                };
            };
            responses: {
                /** @description Created */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["catalog.Barcode"];
                        };
                    };
                };
                /** @description Conflict */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/products/{id}/units/{unitId}/price": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /**
         * Set harga jual satu unit
         * @description If-Match memakai versi unit. Tidak mengaktifkan penjualan.
         */
        patch: {
            parameters: {
                query?: never;
                header: {
                    /** @description Versi unit */
                    "If-Match": string;
                };
                path: {
                    /** @description ID produk */
                    id: string;
                    /** @description ID product_unit */
                    unitId: string;
                };
                cookie?: never;
            };
            /** @description Harga */
            requestBody: {
                content: {
                    "application/json": components["schemas"]["catalog.PriceRequest"];
                };
            };
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["catalog.PriceResponse"];
                        };
                    };
                };
                /** @description Precondition Failed */
                412: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/api/v1/products/{id}/units/{unitId}/price-history": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Histori harga satu unit, terbaru dulu */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    /** @description ID produk */
                    id: string;
                    /** @description ID product_unit */
                    unitId: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["catalog.PriceHistory"][];
                        };
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/purchases": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Riwayat pembelian, terbaru dulu */
        get: {
            parameters: {
                query?: {
                    /** @description Supplier */
                    supplier_id?: string;
                    /** @description Sebagian nomor atau nomor faktur, maks 50 */
                    search?: string;
                    /** @description YYYY-MM-DD, zona toko */
                    from?: string;
                    /** @description YYYY-MM-DD, inklusif */
                    to?: string;
                    /** @description Cursor */
                    cursor?: string;
                    /** @description 1-100 */
                    limit?: number;
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["purchasing.Summary"][];
                            meta?: components["schemas"]["httpx.Meta"];
                        };
                    };
                };
            };
        };
        put?: never;
        /**
         * Posting pembelian lunas yang sudah diterima
         * @description Kas laci (cash_source REGISTER) butuh shift terbuka milik sendiri.
         */
        post: {
            parameters: {
                query?: never;
                header: {
                    /** @description Key */
                    "Idempotency-Key": string;
                };
                path?: never;
                cookie?: never;
            };
            /** @description Pembelian */
            requestBody: {
                content: {
                    "application/json": components["schemas"]["purchasing.PurchaseRequest"];
                };
            };
            responses: {
                /** @description Created */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["purchasing.Purchase"];
                        };
                    };
                };
                /** @description Conflict */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
                /** @description Unprocessable Entity */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/purchases/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Detail pembelian */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    /** @description ID */
                    id: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["purchasing.Purchase"];
                        };
                    };
                };
                /** @description Not Found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/purchases/{id}/corrections": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Koreksi harga beli tanpa memindahkan barang
         * @description Selisih uang lewat laci shift terbuka atau di luar laci. HPP penjualan lama tidak diubah.
         */
        post: {
            parameters: {
                query?: never;
                header: {
                    /** @description Key */
                    "Idempotency-Key": string;
                };
                path: {
                    /** @description ID pembelian */
                    id: string;
                };
                cookie?: never;
            };
            /** @description Koreksi */
            requestBody: {
                content: {
                    "application/json": components["schemas"]["purchasing.CorrectionRequest"];
                };
            };
            responses: {
                /** @description Created */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["purchasing.Correction"];
                        };
                    };
                };
                /** @description Conflict */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
                /** @description Unprocessable Entity */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/purchases/{id}/corrections/preview": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Hitung pembagian selisih sebelum koreksi harga diposting */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    /** @description ID pembelian */
                    id: string;
                };
                cookie?: never;
            };
            /** @description Baris */
            requestBody: {
                content: {
                    "application/json": components["schemas"]["purchasing.CorrectionPreviewRequest"];
                };
            };
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["purchasing.CorrectionPreview"];
                        };
                    };
                };
                /** @description Conflict */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/purchases/{id}/returns": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Retur barang pembelian ke supplier
         * @description Stok keluar memakai HPP rata-rata; selisih dengan uang kembali masuk laporan.
         */
        post: {
            parameters: {
                query?: never;
                header: {
                    /** @description Key */
                    "Idempotency-Key": string;
                };
                path: {
                    /** @description ID pembelian */
                    id: string;
                };
                cookie?: never;
            };
            /** @description Retur */
            requestBody: {
                content: {
                    "application/json": components["schemas"]["purchasing.ReturnRequest"];
                };
            };
            responses: {
                /** @description Created */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["purchasing.Return"];
                        };
                    };
                };
                /** @description Conflict */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
                /** @description Unprocessable Entity */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/purchases/{id}/returns/preview": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Hitung uang kembali sebelum retur ke supplier diposting */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    /** @description ID pembelian */
                    id: string;
                };
                cookie?: never;
            };
            /** @description Baris */
            requestBody: {
                content: {
                    "application/json": components["schemas"]["purchasing.ReturnPreviewRequest"];
                };
            };
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["purchasing.ReturnPreview"];
                        };
                    };
                };
                /** @description Unprocessable Entity */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/registers": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Daftar terminal kasir */
        get: {
            parameters: {
                query?: {
                    /** @description Cursor */
                    cursor?: string;
                    /** @description 1-100 */
                    limit?: number;
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["settings.RegisterTerminal"][];
                            meta?: components["schemas"]["httpx.Meta"];
                        };
                    };
                };
            };
        };
        put?: never;
        /** Tambah terminal */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            /** @description Terminal */
            requestBody: {
                content: {
                    "application/json": components["schemas"]["settings.CreateRegisterRequest"];
                };
            };
            responses: {
                /** @description Created */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["settings.RegisterTerminal"];
                        };
                    };
                };
                /** @description Conflict */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/registers/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Ubah terminal */
        patch: {
            parameters: {
                query?: never;
                header: {
                    /** @description Versi */
                    "If-Match": string;
                };
                path: {
                    /** @description ID */
                    id: string;
                };
                cookie?: never;
            };
            /** @description Perubahan */
            requestBody: {
                content: {
                    "application/json": components["schemas"]["settings.PatchRegisterRequest"];
                };
            };
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["settings.RegisterTerminal"];
                        };
                    };
                };
                /** @description Conflict */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
                /** @description Precondition Failed */
                412: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/api/v1/reports/profit": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Omzet, HPP dan laba
         * @description Bersih setelah retur. net_after_rp tidak memuat biaya di luar laci.
         */
        get: {
            parameters: {
                query: {
                    /** @description YYYY-MM-DD, zona toko */
                    from: string;
                    /** @description YYYY-MM-DD, inklusif */
                    to: string;
                    /** @description json atau csv */
                    format?: string;
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["reporting.ProfitReport"];
                        };
                        "text/csv": {
                            data?: components["schemas"]["reporting.ProfitReport"];
                        };
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/reports/sales": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Omzet, jumlah transaksi dan rincian pembayaran
         * @description total_rp dan rincian pembayaran sudah dikurangi retur.
         */
        get: {
            parameters: {
                query: {
                    /** @description YYYY-MM-DD, zona toko */
                    from: string;
                    /** @description YYYY-MM-DD, inklusif */
                    to: string;
                    /** @description json atau csv */
                    format?: string;
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["reporting.SalesReport"];
                        };
                        "text/csv": {
                            data?: components["schemas"]["reporting.SalesReport"];
                        };
                    };
                };
                /** @description Unprocessable Entity */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                        "text/csv": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/reports/shifts": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Rekonsiliasi shift, terbaru dulu
         * @description from/to opsional, menyaring tanggal buka shift.
         */
        get: {
            parameters: {
                query?: {
                    /** @description YYYY-MM-DD */
                    from?: string;
                    /** @description YYYY-MM-DD */
                    to?: string;
                    /** @description json atau csv */
                    format?: string;
                    /** @description Cursor */
                    cursor?: string;
                    /** @description 1-100 */
                    limit?: number;
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["reporting.Shift"][];
                            meta?: components["schemas"]["httpx.Meta"];
                        };
                        "text/csv": {
                            data?: components["schemas"]["reporting.Shift"][];
                            meta?: components["schemas"]["httpx.Meta"];
                        };
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/reports/stock": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Stok saat ini
         * @description Tanpa filter tanggal. Nilai hanya untuk reports.cost. CSV memuat semua produk.
         */
        get: {
            parameters: {
                query?: {
                    /** @description Hanya stok minimum */
                    low_stock?: boolean;
                    /** @description json atau csv */
                    format?: string;
                    /** @description Cursor */
                    cursor?: string;
                    /** @description 1-100 */
                    limit?: number;
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["inventory.Balance"][];
                            meta?: components["schemas"]["httpx.Meta"];
                        };
                        "text/csv": {
                            data?: components["schemas"]["inventory.Balance"][];
                            meta?: components["schemas"]["httpx.Meta"];
                        };
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/roles": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Role dan izinnya */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["auth.Role"][];
                        };
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/sales": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Riwayat penjualan, terbaru dulu
         * @description Tanpa sales.read.all hanya penjualan milik sendiri.
         */
        get: {
            parameters: {
                query?: {
                    /** @description Shift */
                    cashier_session_id?: string;
                    /** @description Sebagian nomor struk, maks 50 */
                    search?: string;
                    /** @description YYYY-MM-DD, zona toko */
                    from?: string;
                    /** @description YYYY-MM-DD, inklusif */
                    to?: string;
                    /** @description Cursor */
                    cursor?: string;
                    /** @description 1-100 */
                    limit?: number;
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["sales.SaleSummary"][];
                            meta?: components["schemas"]["httpx.Meta"];
                        };
                    };
                };
            };
        };
        put?: never;
        /**
         * Checkout
         * @description Atomik dan idempoten. Ulangi dengan key dan body yang sama bila hasilnya tidak diketahui.
         */
        post: {
            parameters: {
                query?: never;
                header: {
                    /** @description Key */
                    "Idempotency-Key": string;
                };
                path?: never;
                cookie?: never;
            };
            /** @description Penjualan */
            requestBody: {
                content: {
                    "application/json": components["schemas"]["sales.CheckoutRequest"];
                };
            };
            responses: {
                /** @description Created */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["sales.CheckoutResult"];
                        };
                    };
                };
                /** @description Conflict */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
                /** @description Unprocessable Entity */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/sales/quote": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Hitung harga dan rencana pembukaan kemasan
         * @description Hanya membaca; tidak memesan stok.
         */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            /** @description Keranjang */
            requestBody: {
                content: {
                    "application/json": components["schemas"]["sales.QuoteRequest"];
                };
            };
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["sales.Quote"];
                        };
                    };
                };
                /** @description Conflict */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
                /** @description Unprocessable Entity */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/sales/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Detail penjualan */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    /** @description ID */
                    id: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["sales.SaleDetail"];
                        };
                    };
                };
                /** @description Not Found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/sales/{id}/receipt": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Data struk
         * @description Memakai snapshot saat transaksi; membaca ulang tidak mengubah apa pun.
         */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    /** @description ID */
                    id: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["sales.Receipt"];
                        };
                    };
                };
                /** @description Not Found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/sales/{id}/returns": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Retur sebagian atau seluruh nota
         * @description Nota asli tidak diubah. Tunai diambil dari shift terbuka yang dipilih.
         */
        post: {
            parameters: {
                query?: never;
                header: {
                    /** @description Key */
                    "Idempotency-Key": string;
                };
                path: {
                    /** @description ID nota */
                    id: string;
                };
                cookie?: never;
            };
            /** @description Retur */
            requestBody: {
                content: {
                    "application/json": components["schemas"]["sales.SaleReturnRequest"];
                };
            };
            responses: {
                /** @description Created */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["sales.SaleReturn"];
                        };
                    };
                };
                /** @description Conflict */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
                /** @description Unprocessable Entity */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/sales/{id}/returns/preview": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Hitung uang kembali sebelum retur diposting */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    /** @description ID nota */
                    id: string;
                };
                cookie?: never;
            };
            /** @description Baris */
            requestBody: {
                content: {
                    "application/json": components["schemas"]["sales.ReturnPreviewRequest"];
                };
            };
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["sales.ReturnPreview"];
                        };
                    };
                };
                /** @description Unprocessable Entity */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/settings/compliance": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Status kelayakan penjualan terbatas */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["settings.Compliance"];
                        };
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /**
         * Dokumentasikan tinjauan kelayakan
         * @description Tidak dapat mengesampingkan larangan satuan.
         */
        patch: {
            parameters: {
                query?: never;
                header: {
                    /** @description Versi */
                    "If-Match": string;
                };
                path?: never;
                cookie?: never;
            };
            /** @description Hasil tinjauan */
            requestBody: {
                content: {
                    "application/json": components["schemas"]["settings.PatchComplianceRequest"];
                };
            };
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["settings.Compliance"];
                        };
                    };
                };
                /** @description Unprocessable Entity */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/api/v1/settings/store": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Profil toko */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["settings.Store"];
                        };
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /**
         * Ubah profil toko
         * @description Mengubah alamat mencabut kelayakan penjualan terbatas sampai ditinjau ulang.
         */
        patch: {
            parameters: {
                query?: never;
                header: {
                    /** @description Versi */
                    "If-Match": string;
                };
                path?: never;
                cookie?: never;
            };
            /** @description Perubahan */
            requestBody: {
                content: {
                    "application/json": components["schemas"]["settings.PatchStoreRequest"];
                };
            };
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["settings.Store"];
                        };
                    };
                };
                /** @description Precondition Failed */
                412: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/api/v1/suppliers": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Daftar supplier */
        get: {
            parameters: {
                query?: {
                    /** @description Cursor */
                    cursor?: string;
                    /** @description 1-100 */
                    limit?: number;
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["purchasing.Supplier"][];
                            meta?: components["schemas"]["httpx.Meta"];
                        };
                    };
                };
            };
        };
        put?: never;
        /** Tambah supplier */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            /** @description Supplier */
            requestBody: {
                content: {
                    "application/json": components["schemas"]["purchasing.SupplierRequest"];
                };
            };
            responses: {
                /** @description Created */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["purchasing.Supplier"];
                        };
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/suppliers/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Ubah supplier */
        patch: {
            parameters: {
                query?: never;
                header: {
                    /** @description Versi */
                    "If-Match": string;
                };
                path: {
                    /** @description ID */
                    id: string;
                };
                cookie?: never;
            };
            /** @description Perubahan */
            requestBody: {
                content: {
                    "application/json": components["schemas"]["purchasing.SupplierRequest"];
                };
            };
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["purchasing.Supplier"];
                        };
                    };
                };
                /** @description Precondition Failed */
                412: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/api/v1/units": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Daftar unit */
        get: {
            parameters: {
                query?: {
                    /** @description Cursor */
                    cursor?: string;
                    /** @description 1-100 */
                    limit?: number;
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["catalog.MeasureUnit"][];
                            meta?: components["schemas"]["httpx.Meta"];
                        };
                    };
                };
            };
        };
        put?: never;
        /** Tambah unit */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            /** @description Unit */
            requestBody: {
                content: {
                    "application/json": components["schemas"]["catalog.UnitRequest"];
                };
            };
            responses: {
                /** @description Created */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["catalog.MeasureUnit"];
                        };
                    };
                };
                /** @description Conflict */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/units/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /**
         * Ubah unit
         * @description Dimensi tidak bisa diubah bila unit sudah dipakai produk.
         */
        patch: {
            parameters: {
                query?: never;
                header: {
                    /** @description Versi */
                    "If-Match": string;
                };
                path: {
                    /** @description ID */
                    id: string;
                };
                cookie?: never;
            };
            /** @description Perubahan */
            requestBody: {
                content: {
                    "application/json": components["schemas"]["catalog.UnitRequest"];
                };
            };
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["catalog.MeasureUnit"];
                        };
                    };
                };
                /** @description Conflict */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/api/v1/users": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Daftar pengguna */
        get: {
            parameters: {
                query?: {
                    /** @description Cursor */
                    cursor?: string;
                    /** @description 1-100 */
                    limit?: number;
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["auth.User"][];
                            meta?: components["schemas"]["httpx.Meta"];
                        };
                    };
                };
                /** @description Forbidden */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        put?: never;
        /** Buat pengguna */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            /** @description Pengguna */
            requestBody: {
                content: {
                    "application/json": components["schemas"]["auth.CreateUserRequest"];
                };
            };
            responses: {
                /** @description Created */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["auth.User"];
                        };
                    };
                };
                /** @description Conflict */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
                /** @description Unprocessable Entity */
                422: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/users/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Ubah nama, role atau status pengguna */
        patch: {
            parameters: {
                query?: never;
                header: {
                    /** @description Versi */
                    "If-Match": string;
                };
                path: {
                    /** @description ID pengguna */
                    id: string;
                };
                cookie?: never;
            };
            /** @description Perubahan */
            requestBody: {
                content: {
                    "application/json": components["schemas"]["auth.UpdateUserRequest"];
                };
            };
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            data?: components["schemas"]["auth.User"];
                        };
                    };
                };
                /** @description Conflict */
                409: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
                /** @description Precondition Failed */
                412: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        trace?: never;
    };
    "/api/v1/users/{id}/reset-password": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Set password baru dan cabut semua sesi */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    /** @description ID pengguna */
                    id: string;
                };
                cookie?: never;
            };
            /** @description Password baru */
            requestBody: {
                content: {
                    "application/json": components["schemas"]["auth.ResetPasswordRequest"];
                };
            };
            responses: {
                /** @description No Content */
                204: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content?: never;
                };
                /** @description Not Found */
                404: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "*/*": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/health/live": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Proses hidup */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            [key: string]: unknown;
                        };
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/health/ready": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Database dan skema siap */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            [key: string]: unknown;
                        };
                    };
                };
                /** @description Service Unavailable */
                503: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["httpx.ErrorEnvelope"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        "auth.BusinessInfo": {
            code?: string;
            name?: string;
        };
        "auth.ChangePasswordRequest": {
            current_password?: string;
            new_password?: string;
        };
        "auth.CreateUserRequest": {
            display_name?: string;
            password?: string;
            role_ids?: string[];
            username?: string;
        };
        "auth.LoginRequest": {
            code?: string;
            email?: string;
            password?: string;
            username?: string;
        };
        "auth.OutletInfo": {
            id?: string;
            name?: string;
        };
        "auth.ResetPasswordRequest": {
            new_password?: string;
        };
        "auth.Role": {
            code?: string;
            id?: string;
            name?: string;
            permissions?: string[];
        };
        "auth.RoleRef": {
            code?: string;
            id?: string;
        };
        "auth.SessionResponse": {
            business?: components["schemas"]["auth.BusinessInfo"];
            csrf_token?: string;
            outlet?: components["schemas"]["auth.OutletInfo"];
            permissions?: string[];
            timezone?: string;
            user?: components["schemas"]["auth.SessionUser"];
        };
        "auth.SessionUser": {
            display_name?: string;
            id?: string;
            username?: string;
        };
        "auth.UpdateUserRequest": {
            display_name?: string;
            is_active?: boolean;
            role_ids?: string[];
        };
        "auth.User": {
            created_at?: string;
            display_name?: string;
            id?: string;
            is_active?: boolean;
            roles?: components["schemas"]["auth.RoleRef"][];
            username?: string;
            /** @example 0 */
            version?: string;
        };
        "cashier.CloseRequest": {
            actual_cash_rp?: string;
            close_note?: string;
        };
        "cashier.Entry": {
            actor_name?: string;
            amount_rp?: string;
            cashier_session_id?: string;
            direction?: string;
            id?: string;
            kind?: string;
            note?: string;
            number?: string;
            posted_at?: string;
            reversed?: boolean;
            reverses_id?: string;
        };
        "cashier.EntryRequest": {
            amount_rp?: string;
            cashier_session_id?: string;
            kind?: string;
            note?: string;
        };
        "cashier.OpenRequest": {
            opening_cash_rp?: string;
            register_id?: string;
        };
        "cashier.OpenShift": {
            cashier_name?: string;
            id?: string;
            opened_at?: string;
            register_code?: string;
        };
        "cashier.ReverseRequest": {
            note?: string;
        };
        "cashier.View": {
            actual_cash_rp?: string;
            close_note?: string;
            closed_at?: string;
            expected_cash_rp?: string;
            id?: string;
            opened_at?: string;
            opening_cash_rp?: string;
            register_id?: string;
            status?: string;
            user_id?: string;
            variance_rp?: string;
            /** @example 0 */
            version?: string;
        };
        "catalog.AddBarcodeRequest": {
            barcode?: string;
        };
        "catalog.Barcode": {
            barcode?: string;
            id?: string;
            is_active?: boolean;
        };
        "catalog.Brand": {
            id?: string;
            is_active?: boolean;
            name?: string;
            /** @example 0 */
            version?: string;
        };
        "catalog.BrandRequest": {
            is_active?: boolean;
            name?: string;
        };
        "catalog.Category": {
            id?: string;
            is_active?: boolean;
            name?: string;
            regulatory_class?: string;
            /** @example 0 */
            version?: string;
        };
        "catalog.CategoryRequest": {
            is_active?: boolean;
            name?: string;
            regulatory_class?: string;
        };
        "catalog.CreateProductRequest": {
            base_unit_id?: string;
            brand_id?: string;
            category_id?: string;
            inventory_mode?: string;
            is_active?: boolean;
            minimum_base_qty?: string;
            name?: string;
            packaging_edges?: components["schemas"]["catalog.PackagingEdgeInput"][];
            sku?: string;
            units?: components["schemas"]["catalog.ProductUnitInput"][];
        };
        "catalog.LookupResponse": {
            product?: components["schemas"]["catalog.Product"];
            product_unit_id?: string;
        };
        "catalog.MeasureUnit": {
            dimension?: string;
            id?: string;
            is_active?: boolean;
            name?: string;
            symbol?: string;
            /** @example 0 */
            version?: string;
        };
        "catalog.PackagingEdge": {
            /** @example 0 */
            child_count?: string;
            child_product_unit_id?: string;
            parent_product_unit_id?: string;
        };
        "catalog.PackagingEdgeInput": {
            /** @example 0 */
            child_count?: string;
            child_unit_id?: string;
            parent_unit_id?: string;
        };
        "catalog.PatchBarcodeRequest": {
            is_active?: boolean;
        };
        "catalog.PatchProductRequest": {
            brand_id?: string;
            category_id?: string;
            is_active?: boolean;
            minimum_base_qty?: string;
            name?: string;
            sku?: string;
        };
        "catalog.PriceHistory": {
            changed_at?: string;
            changed_by?: string;
            new_price_rp?: string;
            old_price_rp?: string;
            /** @example 0 */
            price_version?: string;
            reason?: string;
        };
        "catalog.PriceRequest": {
            reason?: string;
            selling_price_rp?: string;
        };
        "catalog.PriceResponse": {
            barcodes?: components["schemas"]["catalog.Barcode"][];
            /** @description Hanya dikirim kepada pemegang reports.cost. */
            below_cost_warning?: boolean;
            factor?: string;
            id?: string;
            is_active?: boolean;
            is_purchasable?: boolean;
            is_sellable?: boolean;
            /** @example 0 */
            price_version?: string;
            quantity_step?: string;
            restricted_packaging_code?: string;
            selling_price_rp?: string;
            symbol?: string;
            unit_id?: string;
            unit_name?: string;
            /** @example 0 */
            version?: string;
        };
        "catalog.Product": {
            base_unit_id?: string;
            brand_id?: string;
            category_id?: string;
            id?: string;
            inventory_mode?: string;
            is_active?: boolean;
            minimum_base_qty?: string;
            name?: string;
            packaging_edges?: components["schemas"]["catalog.PackagingEdge"][];
            regulatory_class?: string;
            sku?: string;
            units?: components["schemas"]["catalog.ProductUnit"][];
            /** @example 0 */
            version?: string;
        };
        "catalog.ProductUnit": {
            barcodes?: components["schemas"]["catalog.Barcode"][];
            factor?: string;
            id?: string;
            is_active?: boolean;
            is_purchasable?: boolean;
            is_sellable?: boolean;
            /** @example 0 */
            price_version?: string;
            quantity_step?: string;
            restricted_packaging_code?: string;
            selling_price_rp?: string;
            symbol?: string;
            unit_id?: string;
            unit_name?: string;
            /** @example 0 */
            version?: string;
        };
        "catalog.ProductUnitInput": {
            barcodes?: string[];
            factor?: string;
            is_active?: boolean;
            is_purchasable?: boolean;
            is_sellable?: boolean;
            quantity_step?: string;
            restricted_packaging_code?: string;
            selling_price_rp?: string;
            unit_id?: string;
        };
        "catalog.UnitConfigurationRequest": {
            base_unit_id?: string;
            inventory_mode?: string;
            packaging_edges?: components["schemas"]["catalog.PackagingEdgeInput"][];
            units?: components["schemas"]["catalog.ProductUnitInput"][];
        };
        "catalog.UnitRequest": {
            dimension?: string;
            is_active?: boolean;
            name?: string;
            symbol?: string;
        };
        "httpx.Detail": {
            field?: string;
            reason?: string;
        };
        "httpx.ErrorBody": {
            code?: string;
            details?: components["schemas"]["httpx.Detail"][];
            message?: string;
            request_id?: string;
        };
        "httpx.ErrorEnvelope": {
            error?: components["schemas"]["httpx.ErrorBody"];
        };
        "httpx.Meta": {
            limit?: number;
            next_cursor?: string;
        };
        "importer.Issue": {
            column?: string;
            message?: string;
            row?: number;
        };
        "importer.NewUnit": {
            dimension?: string;
            name?: string;
        };
        "importer.Report": {
            error_count?: number;
            errors?: components["schemas"]["importer.Issue"][];
            new_brands?: string[];
            new_categories?: string[];
            new_units?: components["schemas"]["importer.NewUnit"][];
            products?: number;
            stock_rows?: number;
            stock_value_rp?: string;
            units?: number;
            warnings?: components["schemas"]["importer.Issue"][];
        };
        "inventory.AdjustmentItem": {
            acquisition_cost_rp?: string;
            direction?: string;
            /** @example 0 */
            expected_inventory_version?: string;
            product_unit_id?: string;
            quantity?: string;
        };
        "inventory.AdjustmentRequest": {
            items?: components["schemas"]["inventory.AdjustmentItem"][];
            reason?: string;
        };
        "inventory.Balance": {
            average_cost_per_base?: string;
            base_qty?: string;
            base_unit?: string;
            buckets?: components["schemas"]["inventory.Bucket"][];
            inventory_mode?: string;
            low_stock?: boolean;
            name?: string;
            product_id?: string;
            sku?: string;
            value_rp?: string;
            /** @example 0 */
            version?: string;
        };
        "inventory.Bucket": {
            product_unit_id?: string;
            /** @example 0 */
            quantity?: string;
            unit_name?: string;
        };
        "inventory.MovementView": {
            base_delta?: string;
            bucket_delta?: string;
            created_at?: string;
            id?: string;
            kind?: string;
            product_unit_id?: string;
            qty_after?: string;
            /** @example 0 */
            sequence_no?: string;
            source_id?: string;
            source_item_id?: string;
            source_type?: string;
            value_after_rp?: string;
            value_delta_rp?: string;
        };
        "inventory.OpeningItem": {
            acquisition_cost_rp?: string;
            /** @example 0 */
            expected_inventory_version?: string;
            product_unit_id?: string;
            quantity?: string;
        };
        "inventory.OpeningRequest": {
            items?: components["schemas"]["inventory.OpeningItem"][];
            reason?: string;
        };
        "inventory.Operation": {
            affected_inventory_versions?: components["schemas"]["inventory.OperationVersion"][];
            id?: string;
            posted_at?: string;
            status?: string;
            type?: string;
        };
        "inventory.OperationVersion": {
            product_id?: string;
            /** @example 0 */
            version?: string;
        };
        "inventory.UnpackRequest": {
            confirmed?: boolean;
            reason?: string;
            steps?: components["schemas"]["inventory.UnpackRequestStep"][];
        };
        "inventory.UnpackRequestStep": {
            child_product_unit_id?: string;
            /** @example 0 */
            expected_inventory_version?: string;
            parent_product_unit_id?: string;
            /** @example 0 */
            parent_quantity?: string;
        };
        "inventory.UnpackStep": {
            child_product_unit_id?: string;
            parent_product_unit_id?: string;
            /** @example 0 */
            parent_quantity?: string;
        };
        "payments.Input": {
            amount_rp?: string;
            cash_source?: string;
            external_reference?: string;
            method?: string;
            tendered_rp?: string;
        };
        "purchasing.Correction": {
            actor_name?: string;
            delta_rp?: string;
            id?: string;
            inventory_delta_rp?: string;
            items?: components["schemas"]["purchasing.CorrectionLine"][];
            number?: string;
            posted_at?: string;
            purchase_id?: string;
            reason?: string;
            settlement?: string;
        };
        "purchasing.CorrectionLine": {
            new_cost_rp?: string;
            old_cost_rp?: string;
            product_name?: string;
            purchase_item_id?: string;
            unit_name?: string;
        };
        "purchasing.CorrectionLineRequest": {
            /** @description harga berlaku yang dilihat pengguna */
            expected_cost_rp?: string;
            /** @description total baris yang benar */
            new_cost_rp?: string;
            purchase_item_id?: string;
        };
        "purchasing.CorrectionPreview": {
            delta_rp?: string;
            inventory_delta_rp?: string;
            variance_rp?: string;
        };
        "purchasing.CorrectionPreviewRequest": {
            items?: components["schemas"]["purchasing.CorrectionLineRequest"][];
        };
        "purchasing.CorrectionRequest": {
            cashier_session_id?: string;
            items?: components["schemas"]["purchasing.CorrectionLineRequest"][];
            reason?: string;
            /** @description REGISTER atau EXTERNAL */
            settlement?: string;
        };
        "purchasing.Item": {
            acquisition_cost_rp?: string;
            base_qty?: string;
            /** @description setelah koreksi harga */
            effective_cost_rp?: string;
            factor?: string;
            id?: string;
            line_no?: number;
            product_id?: string;
            product_name?: string;
            product_unit_id?: string;
            quantity?: string;
            returned_qty?: string;
            sku?: string;
            unit_name?: string;
        };
        "purchasing.ItemRequest": {
            acquisition_cost_rp?: string;
            /** @example 0 */
            expected_inventory_version?: string;
            product_unit_id?: string;
            quantity?: string;
        };
        "purchasing.PaymentView": {
            amount_rp?: string;
            cash_source?: string;
            external_reference?: string;
            method?: string;
        };
        "purchasing.Purchase": {
            /** @description Hanya pada respons posting. */
            affected_inventory_versions?: components["schemas"]["inventory.OperationVersion"][];
            cashier_session_id?: string;
            corrections?: components["schemas"]["purchasing.Correction"][];
            id?: string;
            items?: components["schemas"]["purchasing.Item"][];
            number?: string;
            payments?: components["schemas"]["purchasing.PaymentView"][];
            posted_at?: string;
            returns?: components["schemas"]["purchasing.Return"][];
            status?: string;
            supplier_id?: string;
            supplier_invoice?: string;
            supplier_name?: string;
            total_rp?: string;
        };
        "purchasing.PurchaseRequest": {
            cashier_session_id?: string;
            items?: components["schemas"]["purchasing.ItemRequest"][];
            payments?: components["schemas"]["payments.Input"][];
            supplier_id?: string;
            supplier_invoice?: string;
        };
        "purchasing.Return": {
            actor_name?: string;
            id?: string;
            items?: components["schemas"]["purchasing.ReturnLine"][];
            number?: string;
            payments?: components["schemas"]["purchasing.ReturnPayment"][];
            posted_at?: string;
            purchase_id?: string;
            reason?: string;
            refund_rp?: string;
            stock_value_rp?: string;
        };
        "purchasing.ReturnLine": {
            product_name?: string;
            purchase_item_id?: string;
            quantity?: string;
            refund_rp?: string;
            stock_value_rp?: string;
            unit_name?: string;
        };
        "purchasing.ReturnLineRequest": {
            purchase_item_id?: string;
            quantity?: string;
        };
        "purchasing.ReturnPayment": {
            amount_rp?: string;
            cash_source?: string;
            external_reference?: string;
            method?: string;
        };
        "purchasing.ReturnPreview": {
            items?: components["schemas"]["purchasing.ReturnLine"][];
            refund_rp?: string;
        };
        "purchasing.ReturnPreviewRequest": {
            items?: components["schemas"]["purchasing.ReturnLineRequest"][];
        };
        "purchasing.ReturnRequest": {
            cashier_session_id?: string;
            expected_refund_rp?: string;
            items?: components["schemas"]["purchasing.ReturnLineRequest"][];
            payments?: components["schemas"]["payments.Input"][];
            reason?: string;
        };
        "purchasing.Summary": {
            cashier_session_id?: string;
            id?: string;
            number?: string;
            posted_at?: string;
            status?: string;
            supplier_id?: string;
            supplier_invoice?: string;
            supplier_name?: string;
            total_rp?: string;
        };
        "purchasing.Supplier": {
            address?: string;
            id?: string;
            is_active?: boolean;
            name?: string;
            phone?: string;
            /** @example 0 */
            version?: string;
        };
        "purchasing.SupplierRequest": {
            address?: string;
            is_active?: boolean;
            name?: string;
            phone?: string;
        };
        "reporting.AuditEntry": {
            action?: string;
            actor_id?: string;
            created_at?: string;
            entity_id?: string;
            entity_type?: string;
            id?: string;
            reason?: string;
            request_id?: string;
        };
        "reporting.DailyProfit": {
            cogs_rp?: string;
            damaged_loss_rp?: string;
            date?: string;
            expense_rp?: string;
            gross_profit_rp?: string;
            net_after_rp?: string;
            /** @description positif = untung */
            purchase_variance_rp?: string;
            revenue_rp?: string;
        };
        "reporting.DailySales": {
            date?: string;
            gross_rp?: string;
            return_rp?: string;
            /** @description bersih; bisa negatif */
            total_rp?: string;
            transaction_count?: number;
        };
        "reporting.PaymentTotal": {
            amount_rp?: string;
            method?: string;
        };
        "reporting.ProfitReport": {
            cogs_rp?: string;
            daily?: components["schemas"]["reporting.DailyProfit"][];
            damaged_loss_rp?: string;
            expense_rp?: string;
            from?: string;
            gross_profit_rp?: string;
            net_after_rp?: string;
            /** @description positif = untung */
            purchase_variance_rp?: string;
            revenue_rp?: string;
            to?: string;
        };
        "reporting.SalesReport": {
            daily?: components["schemas"]["reporting.DailySales"][];
            from?: string;
            gross_rp?: string;
            payment_breakdown?: components["schemas"]["reporting.PaymentTotal"][];
            return_rp?: string;
            to?: string;
            total_rp?: string;
            transaction_count?: number;
        };
        "reporting.Shift": {
            actual_cash_rp?: string;
            cashier_id?: string;
            cashier_name?: string;
            close_note?: string;
            closed_at?: string;
            expected_cash_rp?: string;
            id?: string;
            opened_at?: string;
            opening_cash_rp?: string;
            register_code?: string;
            status?: string;
            variance_rp?: string;
        };
        "sales.CartLine": {
            product_unit_id?: string;
            quantity?: string;
        };
        "sales.CheckoutItem": {
            /** @example 0 */
            expected_inventory_version?: string;
            /** @example 0 */
            expected_price_version?: string;
            expected_unit_price_rp?: string;
            product_unit_id?: string;
            quantity?: string;
        };
        "sales.CheckoutRequest": {
            cashier_session_id?: string;
            eligibility_confirmed?: boolean;
            /** @example 0 */
            expected_policy_version?: string;
            expected_total_rp?: string;
            items?: components["schemas"]["sales.CheckoutItem"][];
            payments?: components["schemas"]["payments.Input"][];
            unpack_confirmed?: boolean;
            unpack_plan?: components["schemas"]["inventory.UnpackStep"][];
        };
        "sales.CheckoutResult": {
            affected_inventory_versions?: components["schemas"]["inventory.OperationVersion"][];
            id?: string;
            number?: string;
            payments?: components["schemas"]["sales.SalePayment"][];
            posted_at?: string;
            receipt_path?: string;
            status?: string;
            total_rp?: string;
        };
        "sales.Quote": {
            items?: components["schemas"]["sales.QuoteItem"][];
            /** @example 0 */
            policy_version?: string;
            requires_eligibility_confirmation?: boolean;
            total_rp?: string;
            unpack_plan?: components["schemas"]["inventory.UnpackStep"][];
        };
        "sales.QuoteItem": {
            base_qty?: string;
            factor?: string;
            /** @example 0 */
            inventory_version?: string;
            line_total_rp?: string;
            /** @example 0 */
            price_version?: string;
            product_unit_id?: string;
            quantity?: string;
            unit_price_rp?: string;
        };
        "sales.QuoteRequest": {
            cashier_session_id?: string;
            items?: components["schemas"]["sales.CartLine"][];
            /** @description Bila diisi, menggantikan rencana yang disarankan. */
            unpack_plan?: components["schemas"]["inventory.UnpackStep"][];
        };
        "sales.Receipt": {
            cashier_name_snapshot?: string;
            currency?: string;
            items?: components["schemas"]["sales.ReceiptItem"][];
            number?: string;
            payments?: components["schemas"]["sales.SalePayment"][];
            posted_at?: string;
            store_address_snapshot?: string;
            store_name_snapshot?: string;
            total_rp?: string;
        };
        "sales.ReceiptItem": {
            line_total_rp?: string;
            product_name?: string;
            quantity?: string;
            sku?: string;
            unit_name?: string;
            unit_price_rp?: string;
        };
        "sales.ReturnLine": {
            condition?: string;
            product_name?: string;
            quantity?: string;
            refund_rp?: string;
            sale_item_id?: string;
            unit_name?: string;
        };
        "sales.ReturnLineRequest": {
            /** @description SELLABLE atau DAMAGED */
            condition?: string;
            quantity?: string;
            sale_item_id?: string;
        };
        "sales.ReturnPayment": {
            amount_rp?: string;
            external_reference?: string;
            method?: string;
        };
        "sales.ReturnPreview": {
            items?: components["schemas"]["sales.ReturnLine"][];
            total_rp?: string;
        };
        "sales.ReturnPreviewRequest": {
            items?: components["schemas"]["sales.ReturnLineRequest"][];
        };
        "sales.SaleDetail": {
            cashier_id?: string;
            cashier_name?: string;
            cashier_session_id?: string;
            cogs_rp?: string;
            id?: string;
            items?: components["schemas"]["sales.SaleItem"][];
            number?: string;
            payments?: components["schemas"]["sales.SalePayment"][];
            posted_at?: string;
            returns?: components["schemas"]["sales.SaleReturn"][];
            status?: string;
            total_rp?: string;
        };
        "sales.SaleItem": {
            cogs_rp?: string;
            id?: string;
            line_total_rp?: string;
            product_id?: string;
            product_name?: string;
            product_unit_id?: string;
            quantity?: string;
            returned_qty?: string;
            sku?: string;
            unit_name?: string;
            unit_price_rp?: string;
        };
        "sales.SalePayment": {
            amount_rp?: string;
            change_rp?: string;
            external_reference?: string;
            method?: string;
            tendered_rp?: string;
            verification?: string;
        };
        "sales.SaleReturn": {
            actor_name?: string;
            id?: string;
            items?: components["schemas"]["sales.ReturnLine"][];
            number?: string;
            payments?: components["schemas"]["sales.ReturnPayment"][];
            posted_at?: string;
            reason?: string;
            sale_id?: string;
            total_rp?: string;
        };
        "sales.SaleReturnRequest": {
            cashier_session_id?: string;
            expected_total_rp?: string;
            items?: components["schemas"]["sales.ReturnLineRequest"][];
            payments?: components["schemas"]["payments.Input"][];
            reason?: string;
        };
        "sales.SaleSummary": {
            cashier_id?: string;
            cashier_name?: string;
            cashier_session_id?: string;
            cogs_rp?: string;
            id?: string;
            number?: string;
            posted_at?: string;
            status?: string;
            total_rp?: string;
        };
        "settings.Compliance": {
            policy_reviewed_at?: string;
            /** @example 0 */
            policy_version?: string;
            restricted_sales_eligible?: boolean;
            /** @example 0 */
            version?: string;
        };
        "settings.CreateRegisterRequest": {
            code?: string;
            is_active?: boolean;
            name?: string;
        };
        "settings.PatchComplianceRequest": {
            reason?: string;
            restricted_sales_eligible?: boolean;
        };
        "settings.PatchRegisterRequest": {
            code?: string;
            is_active?: boolean;
            name?: string;
        };
        "settings.PatchStoreRequest": {
            address?: string;
            name?: string;
            timezone?: string;
        };
        "settings.RegisterTerminal": {
            code?: string;
            id?: string;
            is_active?: boolean;
            name?: string;
            /** @example 0 */
            version?: string;
        };
        "settings.Store": {
            address?: string;
            name?: string;
            timezone?: string;
            /** @example 0 */
            version?: string;
        };
    };
    responses: never;
    parameters: never;
    requestBodies: {
        postApiV1ProductsImport: {
            content: {
                "multipart/form-data": {
                    /**
                     * Format: binary
                     * @description Berkas .xlsx, maks 1 MB
                     */
                    file: string;
                };
            };
        };
    };
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export type operations = Record<string, never>;
