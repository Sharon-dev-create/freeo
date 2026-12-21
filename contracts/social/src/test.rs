use super::*;
use soroban_sdk::testutils::Address as _;

fn s(env: &Env, text: &str) -> String {
    String::from_str(env, text)
}

#[test]
fn profiles_and_unique_handles() {
    let env = Env::default();
    env.mock_all_auths();
    let id = env.register(Social, ());
    let c = SocialClient::new(&env, &id);
    let alice = Address::generate(&env);
    let bob = Address::generate(&env);
    c.register(&alice, &s(&env, "alice"), &s(&env, ""));
    assert_eq!(c.resolve(&s(&env, "alice")), Some(alice.clone()));
    assert_eq!(
        c.try_register(&bob, &s(&env, "alice"), &s(&env, "")),
        Err(Ok(Error::HandleTaken))
    );
    assert_eq!(
        c.try_register(&bob, &s(&env, "Bob"), &s(&env, "")),
        Err(Ok(Error::InvalidHandle))
    );
    assert_eq!(
        c.try_register(&alice, &s(&env, "alice2"), &s(&env, "")),
        Err(Ok(Error::AlreadyRegistered))
    );
    c.update_bio(&alice, &s(&env, "hello"));
    assert_eq!(c.get_profile(&alice).unwrap().bio, s(&env, "hello"));
}

#[test]
fn publishing_pagination_reply_and_retraction() {
    let env = Env::default();
    env.mock_all_auths();
    let id = env.register(Social, ());
    let c = SocialClient::new(&env, &id);
    let alice = Address::generate(&env);
    let bob = Address::generate(&env);
    assert_eq!(
        c.try_publish(&alice, &s(&env, "hi"), &None),
        Err(Ok(Error::NotRegistered))
    );
    c.register(&alice, &s(&env, "alice"), &s(&env, ""));
    c.register(&bob, &s(&env, "bob"), &s(&env, ""));
    assert_eq!(
        c.try_publish(&alice, &s(&env, ""), &None),
        Err(Ok(Error::InvalidPost))
    );
    assert_eq!(
        c.try_publish(&alice, &String::from_bytes(&env, &[b'a'; 281]), &None),
        Err(Ok(Error::InvalidPost))
    );
    assert_eq!(
        c.try_publish(&alice, &s(&env, "bad reply"), &Some(9)),
        Err(Ok(Error::PostNotFound))
    );
    let first = c.publish(&alice, &s(&env, "first"), &None);
    let second = c.publish(&bob, &s(&env, "reply"), &Some(first.id));
    assert_eq!(first.id, 1);
    assert_eq!(second.id, 2);
    let page = c.timeline(&None, &1);
    assert_eq!(page.posts.get(0).unwrap(), second);
    assert_eq!(page.next_before, Some(2));
    let page = c.timeline(&page.next_before, &1);
    assert_eq!(page.posts.get(0).unwrap(), first);
    assert_eq!(page.next_before, None);
    assert_eq!(c.try_timeline(&None, &0), Err(Ok(Error::InvalidPage)));
    assert_eq!(c.try_retract(&bob, &first.id), Err(Ok(Error::NotAuthor)));
    c.retract(&alice, &first.id);
    let retracted = c.get_post(&first.id).unwrap();
    assert!(retracted.retracted);
    assert!(retracted.body.is_empty());
    assert_eq!(
        c.try_publish(&bob, &s(&env, "reply again"), &Some(first.id)),
        Err(Ok(Error::Retracted))
    );
}

#[test]
fn portable_social_graph_and_reactions() {
    let env = Env::default();
    env.mock_all_auths();
    let id = env.register(Social, ());
    let c = SocialClient::new(&env, &id);
    let alice = Address::generate(&env);
    let bob = Address::generate(&env);
    c.register(&alice, &s(&env, "alice"), &s(&env, ""));
    c.register(&bob, &s(&env, "bob"), &s(&env, ""));
    assert_eq!(c.try_follow(&alice, &alice), Err(Ok(Error::SelfFollow)));
    assert!(c.follow(&alice, &bob));
    assert!(!c.follow(&alice, &bob));
    assert!(c.is_following(&alice, &bob));
    assert_eq!(c.get_following(&alice).len(), 1);
    assert!(c.unfollow(&alice, &bob));
    assert!(!c.unfollow(&alice, &bob));
    assert!(!c.is_following(&alice, &bob));
    let post = c.publish(&bob, &s(&env, "hello"), &None);
    c.set_like(&alice, &post.id, &true);
    assert!(c.is_liked(&alice, &post.id));
    c.set_like(&alice, &post.id, &false);
    assert!(!c.is_liked(&alice, &post.id));
}

#[test]
fn mutations_require_owner_authorization() {
    let env = Env::default();
    env.mock_all_auths();
    let id = env.register(Social, ());
    let c = SocialClient::new(&env, &id);
    let alice = Address::generate(&env);
    let bob = Address::generate(&env);
    c.register(&alice, &s(&env, "alice"), &s(&env, ""));
    c.register(&bob, &s(&env, "bob"), &s(&env, ""));
    let post = c.publish(&alice, &s(&env, "first"), &None);
    env.set_auths(&[]);
    assert!(c
        .try_register(&Address::generate(&env), &s(&env, "eve"), &s(&env, ""))
        .is_err());
    assert!(c.try_update_bio(&alice, &s(&env, "forged")).is_err());
    assert!(c.try_publish(&alice, &s(&env, "forged"), &None).is_err());
    assert!(c.try_follow(&alice, &bob).is_err());
    assert!(c.try_retract(&alice, &post.id).is_err());
    assert!(c.try_set_like(&alice, &post.id, &true).is_err());
    assert_eq!(c.latest_id(), 1);
    assert!(!c.get_post(&post.id).unwrap().retracted);
    assert!(!c.is_following(&alice, &bob));
    assert!(!c.is_liked(&alice, &post.id));
}

#[test]
fn state_changing_boundaries_are_enforced() {
    let env = Env::default();
    env.mock_all_auths();
    let id = env.register(Social, ());
    let c = SocialClient::new(&env, &id);
    let alice = Address::generate(&env);
    let bob = Address::generate(&env);

    c.register(&alice, &s(&env, "alice"), &s(&env, ""));
    c.register(&bob, &s(&env, "bob"), &s(&env, ""));

    // Handle validation is byte-based and rejects non-ASCII characters.
    assert_eq!(
        c.try_register(&Address::generate(&env), &s(&env, "ééé"), &s(&env, "")),
        Err(Ok(Error::InvalidHandle))
    );
    assert_eq!(
        c.try_update_bio(&alice, &String::from_bytes(&env, &[b'x'; 161])),
        Err(Ok(Error::InvalidBio))
    );

    let post = c.publish(&alice, &s(&env, "public"), &None);
    assert_eq!(c.try_set_like(&bob, &post.id, &true), Ok(Ok(())));
    c.retract(&alice, &post.id);
    assert_eq!(
        c.try_set_like(&bob, &post.id, &true),
        Err(Ok(Error::Retracted))
    );
    assert_eq!(c.try_retract(&bob, &post.id), Err(Ok(Error::NotAuthor)));
}

#[test]
fn pagination_and_relationship_limits_are_bounded() {
    let env = Env::default();
    env.mock_all_auths();
    let id = env.register(Social, ());
    let c = SocialClient::new(&env, &id);
    let alice = Address::generate(&env);
    c.register(&alice, &s(&env, "alice"), &s(&env, ""));

    assert_eq!(c.try_timeline(&None, &11), Err(Ok(Error::InvalidPage)));
    assert_eq!(c.try_timeline(&None, &0), Err(Ok(Error::InvalidPage)));
    // Following requires a registered target and rejects self-relationships.
    assert_eq!(c.try_follow(&alice, &alice), Err(Ok(Error::SelfFollow)));
    assert_eq!(
        c.try_follow(&alice, &Address::generate(&env)),
        Err(Ok(Error::NotRegistered))
    );
}
