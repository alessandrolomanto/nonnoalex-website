require "fileutils"

def write_markdown(site, url, content)
  relative = url.sub(%r{\A/}, "")
  path = if relative.empty?
           File.join(site.dest, "index.md")
         elsif relative.end_with?("/")
           File.join(site.dest, relative, "index.md")
         else
           File.join(site.dest, relative.sub(/\.[^.]+\z/, ".md"))
         end

  FileUtils.mkdir_p(File.dirname(path))
  File.write(path, content.strip + "\n")
end

Jekyll::Hooks.register :site, :post_write do |site|
  posts = site.posts.docs
  links = posts.map { |post| "- [#{post.data["title"]}](#{post.url}), #{post.date.strftime("%Y-%m-%d")}" }.join("\n")

  lab = site.pages.select { |page| page.data["layout"] == "experiment" }.sort_by { |page| page.data["experiment"] }.reverse
            .map { |page| "- [#{page.data["title"]}](#{page.url}), experiment #{page.data["experiment"]}, #{page.data["date"].strftime("%Y-%m-%d")}" }.join("\n")

  write_markdown(site, "/", <<~MARKDOWN)
    # NonnoAlex, Alessandro Lo Manto
    > I run the metal under AI, blockchain and the web.

    Alessandro looks after infrastructure and security at [Collect](https://collect.app), a blockchain for digital ownership. Before that he ran production for [Osmosis](https://osmosis.zone). He writes notes on what he builds and what breaks, and tests AI infrastructure on his own machines.

    ## Writing
    #{links}

    ## Lab
    #{lab}

    ## Start here
    - [About](/about/)
    - [Contact](/contact/)
    - [Privacy](/privacy/)
    - [Agent instructions](/llms.txt)
  MARKDOWN

  write_markdown(site, "/lab/", "# Lab\n\n> AI infrastructure experiments on my own machines, with the data and what I did not test.\n\n#{lab}")
  write_markdown(site, "/blog/", "# Blog\n\n> Notes on running things in production.\n\n#{links}")
  write_markdown(site, "/blog/archive/", "# Blog archive\n\n#{links}")

  posts.each do |post|
    write_markdown(site, post.url, "# #{post.data["title"]}\n\nPublished #{post.date.strftime("%Y-%m-%d")}\n\n#{post.content}")
  end

  site.pages.select { |page| page.data["markdown_variant"] }.each do |page|
    write_markdown(site, page.url, "# #{page.data["title"]}\n\n#{page.content}")
  end
end
