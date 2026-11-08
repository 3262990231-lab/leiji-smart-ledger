# Migration runtime configuration

The following values must be configured on the target cloud functions before
real accounts or business writes are enabled. Secret values must not be written
to Git, reports, logs, or the mini program bundle.

| Key | Value source | Required consumers |
| --- | --- | --- |
| `R4_ENTRY_APP_ID` | `wx18411c8100c8cf95` | `authAccount` |
| `R4_ENTRY_ENV_ID` | `cloud1-d0g54l5o1508c879f` | `authAccount` |
| `R4_TERMS_VERSION` | approved terms version | `authAccount` |
| `R4_TERMS_TEXT` | approved terms text | `authAccount` |
| `R4_PRIVACY_VERSION` | approved privacy version | `authAccount` |
| `R4_PRIVACY_TEXT` | approved privacy text | `authAccount` |
| `AE_REQUEST_HMAC_KEY` | fresh 32-byte random secret, hex encoded | `authAccount` |
| `REFERRAL_TOKEN_SECRET` | fresh 32-byte random secret | `agentCode`, `coupon`, `userList` |
| `MIGRATION_ADMIN_ENABLED` | `1` only during account mapping | `migrationAdmin` |
| `MIGRATION_READ_ONLY` | `1` until reconciliation passes | all business write functions |
| `MIGRATION_BOOTSTRAP_ENABLED` | `1` only for first-owner activation | `activationService` |
| `SMS_PROVIDER` | unset in phase 1 | `authAccount` |
| `PAYMENT_ENABLED` | unset in phase 1 | payment functions (not deployed) |

## Phase transitions

1. Import data with `MIGRATION_READ_ONLY=1`.
2. Run collection, storage, and business-summary comparisons.
3. Bootstrap one owner with `MIGRATION_BOOTSTRAP_ENABLED=1`.
4. Map legacy customers with `MIGRATION_ADMIN_ENABLED=1`.
5. Set `MIGRATION_BOOTSTRAP_ENABLED` unset and `MIGRATION_ADMIN_ENABLED` unset.
6. Set `MIGRATION_READ_ONLY=0` only after all acceptance checks pass.
