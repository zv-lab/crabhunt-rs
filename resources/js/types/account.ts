/** An account as the Manage pages show it. */
export interface Account {
    id: number;
    name: string;
    email: string;
    is_admin: boolean;
    disabled: boolean;
    uses_sso: boolean;
    created_at: string;
}
