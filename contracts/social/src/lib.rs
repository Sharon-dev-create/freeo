#![no_std]

use soroban_sdk::{
    contract, contracterror, contractimpl, contracttype, symbol_short, Address, Env, String, Vec,
};

const MAX_HANDLE: u32 = 24;
const MAX_BIO: u32 = 160;
const MAX_POST: u32 = 280;
const MAX_FOLLOWING: u32 = 100;
const MAX_PAGE: u32 = 10;

#[contracterror]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum Error {
    InvalidHandle = 1,
    HandleTaken = 2,
    AlreadyRegistered = 3,
    NotRegistered = 4,
    InvalidBio = 5,
    InvalidPost = 6,
    PostNotFound = 7,
    NotAuthor = 8,
    SelfFollow = 9,
    FollowingLimit = 10,
    InvalidPage = 11,
    Overflow = 12,
    Retracted = 13,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Profile {
    pub owner: Address,
    pub handle: String,
    pub bio: String,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Post {
    pub id: u64,
    pub author: Address,
    pub body: String,
    pub created_at: u64,
    pub reply_to: Option<u64>,
    pub retracted: bool,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Page {
    pub posts: Vec<Post>,
    pub next_before: Option<u64>,
}

#[contracttype]
#[derive(Clone)]
enum Key {
    Profile(Address),
    Handle(String),
    Following(Address),
    Post(u64),
    Latest,
    Like(Address, u64),
}

fn validate_handle(handle: &String) -> Result<(), Error> {
    let len = handle.len();
    if !(3..=MAX_HANDLE).contains(&len) {
        return Err(Error::InvalidHandle);
    }
    let mut bytes = [0u8; MAX_HANDLE as usize];
    handle.copy_into_slice(&mut bytes[..len as usize]);
    if !bytes[0].is_ascii_lowercase()
        || !bytes[..len as usize]
            .iter()
            .all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || *b == b'_')
    {
        return Err(Error::InvalidHandle);
    }
    Ok(())
}

fn require_profile(env: &Env, owner: &Address) -> Result<Profile, Error> {
    env.storage()
        .persistent()
        .get(&Key::Profile(owner.clone()))
        .ok_or(Error::NotRegistered)
}

fn load_post(env: &Env, id: u64) -> Result<Post, Error> {
    env.storage()
        .persistent()
        .get(&Key::Post(id))
        .ok_or(Error::PostNotFound)
}

fn following(env: &Env, owner: &Address) -> Vec<Address> {
    env.storage()
        .persistent()
        .get(&Key::Following(owner.clone()))
        .unwrap_or_else(|| Vec::new(env))
}

fn latest(env: &Env) -> u64 {
    env.storage().persistent().get(&Key::Latest).unwrap_or(0)
}

#[contract]
pub struct Social;

#[contractimpl]
impl Social {
    /// An address owns exactly one immutable handle. No administrator exists.
    pub fn register(
        env: Env,
        owner: Address,
        handle: String,
        bio: String,
    ) -> Result<Profile, Error> {
        owner.require_auth();
        validate_handle(&handle)?;
        if bio.len() > MAX_BIO {
            return Err(Error::InvalidBio);
        }
        let storage = env.storage().persistent();
        let profile_key = Key::Profile(owner.clone());
        let handle_key = Key::Handle(handle.clone());
        if storage.has(&profile_key) {
            return Err(Error::AlreadyRegistered);
        }
        if storage.has(&handle_key) {
            return Err(Error::HandleTaken);
        }
        let profile = Profile {
            owner: owner.clone(),
            handle,
            bio,
        };
        storage.set(&profile_key, &profile);
        storage.set(&handle_key, &owner);
        #[allow(deprecated)]
        env.events()
            .publish((symbol_short!("register"), owner), profile.handle.clone());
        Ok(profile)
    }

    pub fn update_bio(env: Env, owner: Address, bio: String) -> Result<Profile, Error> {
        owner.require_auth();
        if bio.len() > MAX_BIO {
            return Err(Error::InvalidBio);
        }
        let mut profile = require_profile(&env, &owner)?;
        profile.bio = bio;
        env.storage()
            .persistent()
            .set(&Key::Profile(owner), &profile);
        Ok(profile)
    }

    pub fn get_profile(env: Env, owner: Address) -> Option<Profile> {
        env.storage().persistent().get(&Key::Profile(owner))
    }

    pub fn resolve(env: Env, handle: String) -> Option<Address> {
        env.storage().persistent().get(&Key::Handle(handle))
    }

    /// Posts and replies use the same data structure. Text is public ledger data.
    pub fn publish(
        env: Env,
        author: Address,
        body: String,
        reply_to: Option<u64>,
    ) -> Result<Post, Error> {
        author.require_auth();
        require_profile(&env, &author)?;
        if body.is_empty() || body.len() > MAX_POST {
            return Err(Error::InvalidPost);
        }
        if let Some(parent) = reply_to {
            if load_post(&env, parent)?.retracted {
                return Err(Error::Retracted);
            }
        }
        let id = latest(&env).checked_add(1).ok_or(Error::Overflow)?;
        let post = Post {
            id,
            author: author.clone(),
            body,
            created_at: env.ledger().timestamp(),
            reply_to,
            retracted: false,
        };
        let storage = env.storage().persistent();
        storage.set(&Key::Post(id), &post);
        storage.set(&Key::Latest, &id);
        #[allow(deprecated)]
        env.events().publish((symbol_short!("publish"), author), id);
        Ok(post)
    }

    pub fn get_post(env: Env, id: u64) -> Option<Post> {
        env.storage().persistent().get(&Key::Post(id))
    }

    /// Removes body from active contract state, NOT historical ledger copies.
    pub fn retract(env: Env, author: Address, id: u64) -> Result<(), Error> {
        author.require_auth();
        let mut post = load_post(&env, id)?;
        if post.author != author {
            return Err(Error::NotAuthor);
        }
        post.retracted = true;
        post.body = String::from_str(&env, "");
        env.storage().persistent().set(&Key::Post(id), &post);
        #[allow(deprecated)]
        env.events().publish((symbol_short!("retract"), author), id);
        Ok(())
    }

    pub fn latest_id(env: Env) -> u64 {
        latest(&env)
    }

    /// Exclusive cursor. None starts at the newest ID. Includes retracted
    /// placeholders, so pagination has bounded reads and cannot skip replies.
    pub fn timeline(env: Env, before: Option<u64>, limit: u32) -> Result<Page, Error> {
        if limit == 0 || limit > MAX_PAGE {
            return Err(Error::InvalidPage);
        }
        let newest = latest(&env);
        let mut id = match before {
            Some(cursor) => core::cmp::min(newest, cursor.saturating_sub(1)),
            None => newest,
        };
        let mut posts = Vec::new(&env);
        while id > 0 && posts.len() < limit {
            posts.push_back(load_post(&env, id)?);
            id -= 1;
        }
        let next_before = if id > 0 { Some(id + 1) } else { None };
        Ok(Page { posts, next_before })
    }

    pub fn follow(env: Env, owner: Address, target: Address) -> Result<bool, Error> {
        owner.require_auth();
        require_profile(&env, &owner)?;
        require_profile(&env, &target)?;
        if owner == target {
            return Err(Error::SelfFollow);
        }
        let mut list = following(&env, &owner);
        if list.contains(&target) {
            return Ok(false);
        }
        if list.len() >= MAX_FOLLOWING {
            return Err(Error::FollowingLimit);
        }
        list.push_back(target.clone());
        env.storage()
            .persistent()
            .set(&Key::Following(owner.clone()), &list);
        #[allow(deprecated)]
        env.events()
            .publish((symbol_short!("follow"), owner), target);
        Ok(true)
    }

    pub fn unfollow(env: Env, owner: Address, target: Address) -> Result<bool, Error> {
        owner.require_auth();
        require_profile(&env, &owner)?;
        let mut list = following(&env, &owner);
        let Some(index) = list.first_index_of(&target) else {
            return Ok(false);
        };
        list.remove(index);
        env.storage()
            .persistent()
            .set(&Key::Following(owner.clone()), &list);
        #[allow(deprecated)]
        env.events()
            .publish((symbol_short!("unfollow"), owner), target);
        Ok(true)
    }

    pub fn get_following(env: Env, owner: Address) -> Vec<Address> {
        following(&env, &owner)
    }

    pub fn is_following(env: Env, owner: Address, target: Address) -> bool {
        following(&env, &owner).contains(&target)
    }

    /// No global count: each reaction is a small independently readable key.
    pub fn set_like(env: Env, owner: Address, id: u64, liked: bool) -> Result<(), Error> {
        owner.require_auth();
        require_profile(&env, &owner)?;
        let post = load_post(&env, id)?;
        if liked && post.retracted {
            return Err(Error::Retracted);
        }
        let key = Key::Like(owner.clone(), id);
        let storage = env.storage().persistent();
        if liked {
            storage.set(&key, &true);
        } else {
            storage.remove(&key);
        }
        #[allow(deprecated)]
        env.events()
            .publish((symbol_short!("like"), owner, id), liked);
        Ok(())
    }

    pub fn is_liked(env: Env, owner: Address, id: u64) -> bool {
        env.storage().persistent().has(&Key::Like(owner, id))
    }
}

#[cfg(test)]
mod test;
