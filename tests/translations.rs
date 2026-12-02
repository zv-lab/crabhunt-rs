use std::collections::BTreeSet;
use std::fs;
use std::path::Path;

use serde_json::{Map, Value};

/// Every `t('...')` call in the frontend needs an entry in each `lang/*.json` file.
#[test]
fn every_locale_translates_every_frontend_string() {
    let used = frontend_strings(Path::new("resources/js"));
    assert!(!used.is_empty(), "no t('...') calls were found");

    for entry in fs::read_dir("lang").unwrap() {
        let path = entry.unwrap().path();
        let translations: Map<String, Value> = serde_json::from_str(&fs::read_to_string(&path).unwrap()).unwrap();

        let missing: Vec<_> = used.iter().filter(|text| !translations.contains_key(*text)).collect();

        assert!(missing.is_empty(), "{} is missing {missing:#?}", path.display());
    }
}

fn frontend_strings(directory: &Path) -> BTreeSet<String> {
    let mut strings = BTreeSet::new();

    for entry in fs::read_dir(directory).unwrap() {
        let path = entry.unwrap().path();

        if path.is_dir() {
            strings.extend(frontend_strings(&path));
        } else if path
            .extension()
            .is_some_and(|extension| extension == "tsx" || extension == "ts")
        {
            strings.extend(calls(&fs::read_to_string(&path).unwrap()));
        }
    }

    strings
}

fn calls(source: &str) -> Vec<String> {
    source
        .match_indices("t(")
        .filter(|(index, _)| !source[..*index].ends_with(|c: char| c.is_alphanumeric() || c == '_' || c == '.'))
        .filter_map(|(index, _)| {
            let rest = source[index + 2..].trim_start();
            let quote = rest.chars().next().filter(|c| matches!(c, '\'' | '"'))?;
            let end = rest[1..].find(quote)?;
            Some(rest[1..=end].to_owned())
        })
        .collect()
}
