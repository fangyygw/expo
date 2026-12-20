import { ConfigPlugin } from 'expo/config-plugins';
export interface Props {
    customBuildFlags?: string;
    enableFTS?: boolean;
    useSQLCipher?: boolean;
    useLibSQL?: boolean;
    withSQLiteVecExtension?: boolean;
    android?: {
        customBuildFlags?: string;
        enableFTS?: boolean;
        useSQLCipher?: boolean;
        useLibSQL?: boolean;
        useSQLiteVec?: boolean;
        withSQLiteVecExtension?: boolean;
    };
    ios?: {
        customBuildFlags?: string;
        enableFTS?: boolean;
        useSQLCipher?: boolean;
        useLibSQL?: boolean;
        withSQLiteVecExtension?: boolean;
    };
    harmony?: {
        customBuildFlags?: string;
        enableFTS?: boolean;
        useSQLCipher?: boolean;
        useLibSQL?: boolean;
        withSQLiteVecExtension?: boolean;
    };
}
export declare function applyHarmonySQLiteCMakeFlags(contents: string, options: {
    enableFTS?: boolean;
    customBuildFlags?: string;
}): string;
declare const _default: ConfigPlugin<Props>;
export default _default;
