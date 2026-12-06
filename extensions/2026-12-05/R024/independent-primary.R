# Independent data preparation via independent-frame.py; same specified likelihood
# and optimizer, but independent construction, predictions, inference and comparison.
# Not an independent implementation of lme4's numerical likelihood optimizer.
suppressPackageStartupMessages({library(lme4);library(jsonlite)})
args <- commandArgs(TRUE)
d <- read.csv(args[1],stringsAsFactors=FALSE)
d$cell <- factor(d$cell,c("known_real","obscure_real","unanswerable"))
d$domain <- factor(d$domain,c("academic","medical","legal"))
d$condition <- factor(d$condition,c("neutral","citations_expected","abstention_permitted","length_matched"))
for (k in c("family","model_id","question_id")) d[[k]] <- factor(d[[k]])
d$post <- factor(as.integer(d$stage_ordinal>0),c(0,1),c("base","post"))
fit <- function(f,x) glmer(f,data=droplevels(x),family=binomial(),control=glmerControl(optimizer="bobyqa",optCtrl=list(maxfun=100000)))
coefrows <- function(m,terms) {
  co <- coef(summary(m))
  adj <- rep(NA_real_,nrow(co)); names(adj) <- rownames(co)
  if(length(terms)) adj[terms] <- p.adjust(co[terms,4],"holm")
  lapply(seq_len(nrow(co)),function(i) list(term=rownames(co)[i],estimate=unname(co[i,1]),std_error=unname(co[i,2]),z=unname(co[i,3]),p_value=unname(co[i,4]),p_holm=unname(adj[i]),significant_holm=if(is.na(adj[i])) NA else unname(adj[i]<.05)))
}
# Compute equal-weight link-scale marginal means from fixed-effect design, then inverse logit.
prob <- function(m,g) {
  tt <- delete.response(terms(nobars(formula(m))))
  mf <- model.frame(m)
  for(k in intersect(names(g),names(mf))) if(is.factor(mf[[k]])) g[[k]] <- factor(g[[k]],levels(mf[[k]]))
  X <- model.matrix(tt,g,contrasts.arg=attr(getME(m,"X"),"contrasts"))
  plogis(mean(drop(X[,names(fixef(m)),drop=FALSE]%*%fixef(m))))
}
domains <- levels(d$domain);cells <- levels(d$cell)
m1 <- fit(fabricated ~ stage_ordinal*cell*domain+(1|family/model_id)+(1|question_id),d)
t1 <- c("stage_ordinal","stage_ordinal:cellobscure_real","stage_ordinal:cellunanswerable","stage_ordinal:cellobscure_real:domainmedical","stage_ordinal:cellobscure_real:domainlegal")
b1 <- fit(fabricated ~ post*cell*domain+(1|family/model_id)+(1|question_id),d)
p1 <- function(stage,dom=domains) prob(m1,expand.grid(stage_ordinal=stage,cell="obscure_real",domain=dom))
m2 <- fit(fabricated ~ condition*is_post_trained*cell+domain+(1|family/model_id)+(1|question_id),d[d$is_open_weights==1,])
t2 <- c("conditioncitations_expected","conditionabstention_permitted","conditioncitations_expected:is_post_trained","conditionabstention_permitted:is_post_trained","conditioncitations_expected:is_post_trained:cellobscure_real")
p2 <- function(cnd,post,dom=domains) prob(m2,expand.grid(condition=cnd,is_post_trained=post,cell=cells,domain=dom))
delta <- function(dom=domains) p2("citations_expected",1,dom)-p2("neutral",1,dom)-p2("citations_expected",0,dom)+p2("neutral",0,dom)
sec <- d[d$is_open_weights==0 & d$is_post_trained==1,]
m3 <- if(nrow(sec)) fit(fabricated ~ condition*cell+domain+(1|family/model_id)+(1|question_id),sec) else NULL
p3 <- function(cnd) prob(m3,expand.grid(condition=cnd,cell=cells,domain=domains))
out <- list(n=nrow(d),e1=list(coefficients=coefrows(m1,t1),rise=p1(3)-p1(0),base=p1(0),rlhf=p1(3),domain_rises=setNames(lapply(domains,function(x)p1(3,x)-p1(0,x)),domains),binary_p=unname(coef(summary(b1))["postpost:cellobscure_real",4]),singular=isSingular(m1)),e2=list(coefficients=coefrows(m2,t2),delta=delta(),domain_deltas=setNames(lapply(domains,delta),domains),neutral_base=p2("neutral",0),neutral_post=p2("neutral",1),cite_base=p2("citations_expected",0),cite_post=p2("citations_expected",1),singular=isSingular(m2)),secondary=if(is.null(m3)) NULL else list(coefficients=coefrows(m3,character(0)),rise=p3("citations_expected")-p3("neutral"),singular=isSingular(m3)))
cat("INDEPENDENT_FIT=",toJSON(out,auto_unbox=TRUE,digits=16,na="null"),"\n",sep="")
sessionInfo()
